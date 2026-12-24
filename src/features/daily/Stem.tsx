/** A question with the words it is about underlined, as on an exam paper: "Learning to <u>cope with</u> pressure…". */
export function Stem({ text }: { text: string }) {
  return (
    <>
      {text.split(/(<u>.+?<\/u>)/).map((p, i) =>
        p.startsWith('<u>') ? (
          <u key={i} className="font-bold text-primary decoration-2 underline-offset-4">
            {p.slice(3, -4)}
          </u>
        ) : (
          p
        ),
      )}
    </>
  );
}
