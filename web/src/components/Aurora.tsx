export function Aurora({ tone = 'violet', intensity = 1 }: { tone?: 'violet' | 'amber' | 'ice'; intensity?: number }) {
  const palette =
    tone === 'amber'
      ? ['rgba(168, 85, 247, 0.42)', 'rgba(244, 114, 182, 0.22)', 'rgba(148, 163, 184, 0.18)']
      : tone === 'ice'
        ? ['rgba(139, 92, 246, 0.32)', 'rgba(56, 189, 248, 0.18)', 'rgba(203, 213, 225, 0.14)']
        : ['rgba(139, 92, 246, 0.45)', 'rgba(217, 70, 239, 0.24)', 'rgba(148, 163, 184, 0.16)'];

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute -left-[18%] -top-[26%] h-[62vh] w-[62vw] rounded-full blur-[110px] animate-aurora"
        style={{ background: `radial-gradient(circle at 30% 30%, ${palette[0]}, transparent 70%)`, opacity: 0.9 * intensity }}
      />
      <div
        className="absolute -right-[14%] top-[6%] h-[52vh] w-[48vw] rounded-full blur-[120px] animate-aurora [animation-delay:-8s]"
        style={{ background: `radial-gradient(circle at 60% 40%, ${palette[1]}, transparent 72%)`, opacity: 0.8 * intensity }}
      />
      <div
        className="absolute bottom-[-30%] left-[22%] h-[58vh] w-[56vw] rounded-full blur-[130px] animate-aurora [animation-delay:-15s]"
        style={{ background: `radial-gradient(circle at 50% 50%, ${palette[2]}, transparent 70%)`, opacity: 0.75 * intensity }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_50%_0%,transparent_20%,#06050A_88%)]" />
    </div>
  );
}
