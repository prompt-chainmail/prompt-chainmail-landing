export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">Missing page</h1>
      <p className="mt-2 text-muted-foreground">That URL is not in the route table.</p>
    </div>
  );
}
