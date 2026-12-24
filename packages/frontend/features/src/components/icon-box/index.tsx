export function IconBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-primary/15 w-fit rounded-xl p-3" aria-hidden="true">
      {children}
    </div>
  );
}
