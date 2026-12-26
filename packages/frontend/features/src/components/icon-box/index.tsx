export function IconBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-primary-tint w-fit rounded-xl p-3" aria-hidden="true">
      {children}
    </div>
  );
}
