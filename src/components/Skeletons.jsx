import './Skeletons.css';

export function ProductCardSkeleton() {
  return (
    <div className="qs-skel-card" aria-hidden="true">
      <div className="qs-skel qs-skel-card__media" />
      <div className="qs-skel-card__body">
        <div className="qs-skel" style={{ inlineSize: '36%', blockSize: 12 }} />
        <div className="qs-skel" style={{ inlineSize: '88%', blockSize: 18 }} />
        <div className="qs-skel-card__sizes">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="qs-skel" style={{ inlineSize: 32, blockSize: 28 }} />
          ))}
        </div>
        <div className="qs-skel" style={{ inlineSize: '52%', blockSize: 20, marginBlockStart: 6 }} />
        <div className="qs-skel" style={{ inlineSize: '100%', blockSize: 34 }} />
        <div className="qs-skel" style={{ inlineSize: '100%', blockSize: 40, borderRadius: 6 }} />
      </div>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="container qs-skel-pdp" aria-label="Cargando producto..." role="status">
      <div className="qs-skel-pdp__gallery" aria-hidden="true">
        <div className="qs-skel-pdp__thumbs">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="qs-skel" style={{ inlineSize: 76, blockSize: 76, borderRadius: 6 }} />
          ))}
        </div>
        <div className="qs-skel" style={{ aspectRatio: '1 / 1', borderRadius: 14 }} />
      </div>

      <div className="qs-skel-pdp__info" aria-hidden="true">
        <div className="qs-skel" style={{ inlineSize: '40%', blockSize: 16 }} />
        <div className="qs-skel" style={{ inlineSize: '85%', blockSize: 36 }} />
        <div className="qs-skel" style={{ inlineSize: '100%', blockSize: 132, borderRadius: 10 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="qs-skel" style={{ blockSize: 46, borderRadius: 6 }} />
          ))}
        </div>
        <div className="qs-skel" style={{ inlineSize: '100%', blockSize: 50, borderRadius: 6 }} />
        <div className="qs-skel" style={{ inlineSize: '100%', blockSize: 46, borderRadius: 6 }} />
      </div>
    </div>
  );
}
