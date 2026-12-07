import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test, { after, describe } from "node:test";

const BASE_URL = process.env.MEETMIND_TEST_URL || "http://127.0.0.1:5173";
const DB_PATH = path.resolve(process.cwd(), "data/meetmind_db.json");

function createToneWavBuffer(durationSec = 2.0, freqHz = 440, sampleRate = 16000) {
  const numSamples = Math.round(durationSec * sampleRate);
  const pcm = Buffer.alloc(numSamples * 2);
  for (let i = 0; i < numSamples; i++) {
    const sample = Math.round(Math.sin((2 * Math.PI * freqHz * i) / sampleRate) * 6000);
    pcm.writeInt16LE(sample, i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

const createdUserIds = new Set();
const createdEmails = new Set();
const createdResourceIds = new Set();

async function registerUser(prefix) {
  const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const email = `${prefix}_${unique}@meetmind.test`;
  const password = `UpPlay!${unique}9`;
  createdEmails.add(email);

  const res = await fetch(`${BASE_URL}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      name: `Tester ${prefix}`,
      email,
      password,
      confirmPassword: password,
      department: "QA",
    }),
  });
  const data = await res.json();
  assert.equal(res.status, 201, `Register failed: ${JSON.stringify(data)}`);
  createdUserIds.add(data.user.id);
  return { email, password, token: data.token, user: data.user };
}

describe("MeetMind AI — Durable Upload Sessions, Auto-Transcription & Audio Playback Suite", () => {
  after(() => {
    if (!fs.existsSync(DB_PATH)) return;
    try {
      const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
      if (Array.isArray(db.users)) {
        db.users = db.users.filter((u) => !createdUserIds.has(u.id) && !createdEmails.has(u.email));
      }
      if (Array.isArray(db.authSessions)) {
        db.authSessions = db.authSessions.filter((s) => !createdUserIds.has(s.userId));
      }
      if (Array.isArray(db.meetings)) {
        db.meetings = db.meetings.filter((m) => !createdResourceIds.has(m.id));
      }
      if (Array.isArray(db.lectures)) {
        db.lectures = db.lectures.filter((l) => !createdResourceIds.has(l.id));
      }
      if (Array.isArray(db.jobs)) {
        db.jobs = db.jobs.filter((j) => !createdResourceIds.has(j.resourceId));
      }
      if (Array.isArray(db.uploadSessions)) {
        db.uploadSessions = db.uploadSessions.filter((s) => !createdUserIds.has(s.userId));
      }
      if (Array.isArray(db.deletedResourceIds)) {
        db.deletedResourceIds = db.deletedResourceIds.filter((id) => !createdResourceIds.has(id));
      }
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
    } catch {
      // ignore cleanup errors
    }
  });

  test("1. Health endpoint reports durable audio storage diagnostics without exposing secrets", async () => {
    const res = await fetch(`${BASE_URL}/api/v1/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.audioStorage, "Health endpoint must include audioStorage diagnostics");
    assert.ok(
      ["local-fs", "vercel-blob", "postgres-bytea", "ephemeral-tmp"].includes(
        body.audioStorage.provider,
      ),
    );
    assert.equal(typeof body.audioStorage.durable, "boolean");
    const serialized = JSON.stringify(body);
    assert.doesNotMatch(serialized, /vercel_blob_rw_|postgres:\/\//i);
  });

  test("2. Durable chunked upload completes idempotently, starts job automatically, and streams full + HTTP 206 Range audio & download via scoped media token", async () => {
    const owner = await registerUser("upload_owner");
    const intruder = await registerUser("upload_other");
    const wavBuf = createToneWavBuffer(1.5, 440, 16000);
    const idemKey = `idem_test_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    // 1. Initialize chunked upload session
    const initRes = await fetch(`${BASE_URL}/api/v1/recordings/upload/init`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${owner.token}`,
        "Idempotency-Key": idemKey,
      },
      body: JSON.stringify({
        type: "lecture",
        title: "Chunked Upload & Playback Verification",
        courseCode: "CS 501",
        language: "en",
        fileName: "test_tone_playback.wav",
        fileSize: wavBuf.length,
        idempotencyKey: idemKey,
      }),
    });
    assert.equal(initRes.status, 201);
    const initJson = await initRes.json();
    assert.ok(initJson.uploadId, "uploadId must be returned");
    assert.ok(initJson.sessionToken, "signed sessionToken must be returned");
    assert.ok(initJson.recommendedConcurrency >= 1);

    // 2. Upload 3 chunks (and retry chunk 1 to verify idempotent overwrite without corruption)
    const partSize = Math.ceil(wavBuf.length / 3);
    const chunks = [
      wavBuf.subarray(0, partSize),
      wavBuf.subarray(partSize, partSize * 2),
      wavBuf.subarray(partSize * 2),
    ];

    const uploadChunk = async (idx, buf) => {
      const r = await fetch(
        `${BASE_URL}/api/v1/recordings/upload/chunk?uploadId=${encodeURIComponent(initJson.uploadId)}&index=${idx}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream",
            Authorization: `Bearer ${owner.token}`,
            "X-Upload-Session-Token": initJson.sessionToken,
          },
          body: buf,
        },
      );
      const j = await r.json();
      assert.equal(r.status, 200, `Chunk ${idx} upload failed: ${JSON.stringify(j)}`);
      return j;
    };

    await uploadChunk(0, chunks[0]);
    await uploadChunk(1, chunks[1]);
    await uploadChunk(1, chunks[1]); // idempotent retry overwrite
    await uploadChunk(2, chunks[2]);

    // 3. Complete chunked upload -> automatic job creation (no Retry required!)
    const completeRes = await fetch(`${BASE_URL}/api/v1/recordings/upload/complete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${owner.token}`,
        "X-Upload-Session-Token": initJson.sessionToken,
      },
      body: JSON.stringify({
        uploadId: initJson.uploadId,
        sessionToken: initJson.sessionToken,
      }),
    });
    const completeJson = await completeRes.json();
    assert.equal(
      completeRes.status,
      202,
      `Chunked upload complete failed: ${JSON.stringify(completeJson)}`,
    );
    assert.ok(completeJson.jobId, "Transcription job must start automatically");
    assert.ok(completeJson.resourceId, "Recording resourceId must be returned");
    createdResourceIds.add(completeJson.resourceId);

    // 4. Re-calling /upload/complete MUST be idempotent (never 404 "Upload session not found or expired")
    const replayCompleteRes = await fetch(`${BASE_URL}/api/v1/recordings/upload/complete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${owner.token}`,
        "X-Upload-Session-Token": initJson.sessionToken,
      },
      body: JSON.stringify({
        uploadId: initJson.uploadId,
        sessionToken: initJson.sessionToken,
      }),
    });
    const replayJson = await replayCompleteRes.json();
    assert.equal(replayCompleteRes.status, 202);
    assert.equal(replayJson.deduplicated, true);
    assert.equal(replayJson.jobId, completeJson.jobId);
    assert.equal(replayJson.resourceId, completeJson.resourceId);

    // 5. Fetch lecture record and verify signed audioUrl & downloadUrl are attached
    const lecRes = await fetch(`${BASE_URL}/api/v1/lectures/${completeJson.resourceId}`, {
      headers: { Authorization: `Bearer ${owner.token}` },
    });
    assert.equal(lecRes.status, 200);
    const lecture = await lecRes.json();
    assert.ok(lecture.audioUrl?.includes("?mt="), "Lecture must expose signed audioUrl");
    assert.ok(lecture.downloadUrl?.includes("?mt="), "Lecture must expose signed downloadUrl");

    // 6. Verify security: unauthenticated audio request MUST be 401; intruder MUST be 403
    const unauthRes = await fetch(`${BASE_URL}/api/v1/recordings/audio/${completeJson.resourceId}`);
    assert.equal(unauthRes.status, 401, "Unauthenticated audio request must return 401");

    const forbiddenRes = await fetch(
      `${BASE_URL}/api/v1/recordings/audio/${completeJson.resourceId}`,
      { headers: { Authorization: `Bearer ${intruder.token}` } },
    );
    assert.equal(forbiddenRes.status, 403, "Cross-user audio request must return 403");

    // 7. Verify native HTML5 <audio> playback via signed ?mt= URL (NO cookies, NO Bearer header!)
    const headRes = await fetch(`${BASE_URL}${lecture.audioUrl}`, { method: "HEAD" });
    assert.equal(headRes.status, 200, "HEAD on signed audioUrl must return 200");
    assert.equal(headRes.headers.get("accept-ranges"), "bytes");
    assert.equal(headRes.headers.get("content-type"), "audio/wav");
    assert.equal(Number(headRes.headers.get("content-length")), wavBuf.length);

    const fullRes = await fetch(`${BASE_URL}${lecture.audioUrl}`);
    assert.equal(fullRes.status, 200);
    const fullBytes = Buffer.from(await fullRes.arrayBuffer());
    assert.equal(fullBytes.length, wavBuf.length);
    assert.equal(fullBytes.subarray(0, 4).toString("ascii"), "RIFF");
    assert.ok(fullBytes.equals(wavBuf), "Streamed audio must match uploaded bytes identically");

    // 8. Verify HTTP 206 Range Seeking (start-end, open-ended, suffix, and 416 out-of-range)
    const range1 = await fetch(`${BASE_URL}${lecture.audioUrl}`, {
      headers: { Range: "bytes=0-1023" },
    });
    assert.equal(range1.status, 206);
    assert.equal(range1.headers.get("content-range"), `bytes 0-1023/${wavBuf.length}`);
    assert.equal(Number(range1.headers.get("content-length")), 1024);
    const r1Buf = Buffer.from(await range1.arrayBuffer());
    assert.ok(r1Buf.equals(wavBuf.subarray(0, 1024)));

    const rangeOpen = await fetch(`${BASE_URL}${lecture.audioUrl}`, {
      headers: { Range: "bytes=1024-" },
    });
    assert.equal(rangeOpen.status, 206);
    const rOpenBuf = Buffer.from(await rangeOpen.arrayBuffer());
    assert.equal(rOpenBuf.length, wavBuf.length - 1024);

    const rangeSuffix = await fetch(`${BASE_URL}${lecture.audioUrl}`, {
      headers: { Range: "bytes=-512" },
    });
    assert.equal(rangeSuffix.status, 206);
    const rSufBuf = Buffer.from(await rangeSuffix.arrayBuffer());
    assert.equal(rSufBuf.length, 512);
    assert.ok(rSufBuf.equals(wavBuf.subarray(wavBuf.length - 512)));

    const rangeOob = await fetch(`${BASE_URL}${lecture.audioUrl}`, {
      headers: { Range: "bytes=99999999-" },
    });
    assert.equal(rangeOob.status, 416);

    // 9. Verify Download endpoint via signed ?mt= URL (NO cookies/Bearer needed)
    const dlRes = await fetch(`${BASE_URL}${lecture.downloadUrl}`);
    assert.equal(dlRes.status, 200);
    assert.match(dlRes.headers.get("content-disposition") || "", /attachment;/i);
    const dlBuf = Buffer.from(await dlRes.arrayBuffer());
    assert.ok(dlBuf.equals(wavBuf));

    // 10. Verify /audio-access metadata endpoint
    const accessRes = await fetch(
      `${BASE_URL}/api/v1/recordings/${completeJson.resourceId}/audio-access`,
      { headers: { Authorization: `Bearer ${owner.token}` } },
    );
    assert.equal(accessRes.status, 200);
    const accessJson = await accessRes.json();
    assert.equal(accessJson.available, true);
    assert.equal(accessJson.sizeBytes, wavBuf.length);
    assert.equal(accessJson.mimeType, "audio/wav");

    // 11. Verify persistence across Logout + Login
    await fetch(`${BASE_URL}/api/v1/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${owner.token}` },
    });
    const reloginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: owner.email, password: owner.password }),
    });
    assert.equal(reloginRes.status, 200);
    const relogin = await reloginRes.json();
    const afterLoginLec = await (
      await fetch(`${BASE_URL}/api/v1/lectures/${completeJson.resourceId}`, {
        headers: { Authorization: `Bearer ${relogin.token}` },
      })
    ).json();
    const afterLoginAudio = await fetch(`${BASE_URL}${afterLoginLec.audioUrl}`, { method: "HEAD" });
    assert.equal(afterLoginAudio.status, 200, "Audio must remain playable after logout & re-login");

    // 12. Cancel background job & safely delete recording (removes audio cleanly)
    await fetch(`${BASE_URL}/api/v1/jobs/${completeJson.jobId}/cancel`, {
      method: "POST",
      headers: { Authorization: `Bearer ${relogin.token}` },
    }).catch(() => {});
    const delRes = await fetch(`${BASE_URL}/api/v1/lectures/${completeJson.resourceId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${relogin.token}` },
    });
    assert.equal(delRes.status, 200);
    const deletedAudio = await fetch(
      `${BASE_URL}/api/v1/recordings/audio/${completeJson.resourceId}`,
      { headers: { Authorization: `Bearer ${relogin.token}` } },
    );
    assert.equal(deletedAudio.status, 404, "Deleted recording audio must return 404");
  });

  test("3. Serves real magic-byte MIME type even when a recording carries a mismatched .m4a filename", async () => {
    const owner = await registerUser("mime_magic");
    const wavBytes = createToneWavBuffer(1.0, 520, 16000);
    const form = new FormData();
    form.append("type", "meeting");
    form.append("title", "WAV Disguised As M4A Test");
    form.append("language", "en");
    form.append("file", new Blob([wavBytes], { type: "audio/mp4" }), "whatsapp_voice.m4a");

    const upRes = await fetch(`${BASE_URL}/api/v1/recordings/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${owner.token}` },
      body: form,
    });
    const upJson = await upRes.json();
    assert.equal(upRes.status, 202, `Upload failed: ${JSON.stringify(upJson)}`);
    createdResourceIds.add(upJson.resourceId);

    const headRes = await fetch(`${BASE_URL}/api/v1/recordings/audio/${upJson.resourceId}`, {
      method: "HEAD",
      headers: { Authorization: `Bearer ${owner.token}` },
    });
    assert.equal(headRes.status, 200);
    assert.equal(
      headRes.headers.get("content-type"),
      "audio/wav",
      "Server must inspect real binary magic bytes and serve audio/wav instead of audio/mp4",
    );

    const storageSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/server/storage.ts"),
      "utf-8",
    );
    assert.match(storageSrc, /0x1a[\s\S]*0x45[\s\S]*0xdf[\s\S]*0xa3[\s\S]*audio\/webm/);

    await fetch(`${BASE_URL}/api/v1/jobs/${upJson.jobId}/cancel`, {
      method: "POST",
      headers: { Authorization: `Bearer ${owner.token}` },
    }).catch(() => {});
    await fetch(`${BASE_URL}/api/v1/meetings/${upJson.resourceId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${owner.token}` },
    });
  });
});
