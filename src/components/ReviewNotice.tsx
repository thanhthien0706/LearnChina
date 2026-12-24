export function ReviewNotice({ notes, label = "Cần đối chiếu với PDF" }: { notes?: string; label?: string }) {
  return (
    <div role="note" className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <strong>⚠ {label}.</strong> {notes}
    </div>
  );
}
