export function EffortRead({ text }: { text: string }) {
  return (
    <blockquote className="border-l-2 border-ember bg-ember/10 px-4 py-3 text-[15px] leading-7 text-ink">
      {text}
    </blockquote>
  );
}
