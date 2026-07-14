export default function IconButton({
  title,
  onClick,
  children,
  className = "",
}: {
  title: string;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`rounded-full p-2 opacity-60 transition hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10 ${className}`}
    >
      {children}
    </button>
  );
}
