export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-[#666C77] mb-1.5">
        {label}
      </span>
      {children}
    </label>
  );
}

export function SaveButton({ saving }: { saving: boolean }) {
  return (
    <button
      type="submit"
      disabled={saving}
      className="bg-[#E20A17] text-white font-bold px-6 py-2.5 rounded-lg hover:bg-[#17181B] transition-colors disabled:opacity-60"
    >
      {saving ? "Хадгалж байна…" : "Ноорог хадгалж шалгах"}
    </button>
  );
}
