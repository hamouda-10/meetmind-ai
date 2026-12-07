import { Globe, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUIStore } from "@/stores/ui-store";
import { useTranslation, type LanguageCode } from "@/lib/i18n";

const LANGS: { code: LanguageCode; label: string; native: string }[] = [
  { code: "EN", label: "English", native: "English (US)" },
  { code: "AR", label: "العربية", native: "العربية (RTL)" },
];

export function LanguageSwitch() {
  const language = useUIStore((s) => s.language);
  const setUiLanguage = useUIStore((s) => s.setLanguage);
  const { setLanguage: setI18nLanguage, t } = useTranslation();

  const handleSelect = (code: LanguageCode) => {
    setUiLanguage(code);
    setI18nLanguage(code);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex h-10 sm:h-9 items-center gap-1.5 px-2.5 sm:px-3 rounded-lg border border-border bg-card text-xs font-semibold text-foreground transition-colors hover:border-[#A9DDE8] hover:bg-[#F0FAFC] hover:text-primary cursor-pointer"
          title="Switch Language / تغيير اللغة"
        >
          <Globe className="h-4 w-4 text-[#079FBE] shrink-0" />
          <span className="whitespace-nowrap">{language === "AR" ? "العربية" : "EN"}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 p-1 bg-popover border-border shadow-lg">
        <DropdownMenuLabel className="px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#078AA8]">
          {t("language")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-border" />
        {LANGS.map((l) => {
          const isSelected = language === l.code;
          return (
            <DropdownMenuItem
              key={l.code}
              onClick={() => handleSelect(l.code)}
              className="flex items-center justify-between cursor-pointer px-2 py-1.5 rounded-md hover:bg-[#E5F6FA] hover:text-[#078AA8]"
            >
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-[#079FBE]">{l.code}</span>
                <span className="text-xs text-foreground">{l.native}</span>
              </div>
              {isSelected && <Check className="h-3.5 w-3.5 text-[#079FBE]" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
