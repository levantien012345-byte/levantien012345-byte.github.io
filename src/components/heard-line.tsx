export function HeardLine({ transcript, marks }: { transcript: string; marks: Array<"good" | "bad"> }) {
  if (!transcript) return null;
  const chars = [...transcript];
  return (
    <p data-heard={transcript} lang="zh-Hans" translate="no" data-no-translate className="hanzi mt-2 text-lg leading-8">
      {chars.map((char, index) => (
        <span key={`${char}-${index}`} className={marks[index] === "good" ? "text-jade" : "text-cinnabar"}>{char}</span>
      ))}
    </p>
  );
}
