import { GENDERS, GENDER_LABELS, type Gender } from "@/lib/constants";

/** İki büyük seçenek: Kadın / Erkek. Form içinde radyo. */
export function GenderPicker({ value, name = "gender" }: { value?: Gender; name?: string }) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Cinsiyet">
      {GENDERS.map((g) => (
        <label key={g} className="cursor-pointer">
          <input type="radio" name={name} value={g} defaultChecked={value === g} required className="peer sr-only" />
          <span
            className={`block rounded-2xl border-2 border-border bg-surface py-3.5 text-center text-base font-medium transition peer-checked:border-current peer-checked:bg-surface-2 ${
              g === "kadin" ? "peer-checked:text-[#c2457a]" : "peer-checked:text-[#2b6cb0]"
            }`}
          >
            {GENDER_LABELS[g]}
          </span>
        </label>
      ))}
    </div>
  );
}
