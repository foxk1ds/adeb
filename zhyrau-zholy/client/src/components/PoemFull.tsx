// Толғаудың толық мәтіні — ашылатын блок (мұғалімге көрсету және WebGL-сіз режим үшін).
export function PoemFull({ title, stanzas }: { title: string; stanzas: string[][] }) {
  return (
    <details className="poem-full">
      <summary>{title}</summary>
      <div className="poem-full-body">
        {stanzas.map((s, i) => (
          <p key={i} className="verse small-verse">
            {s.map((l, j) => (
              <span key={j}>{l}</span>
            ))}
          </p>
        ))}
      </div>
    </details>
  );
}
