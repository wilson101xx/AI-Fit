import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold">Not found</h1>
      <p className="text-sm text-muted">That page or activity is not in the local store.</p>
      <Link href="/" className="text-sm text-ember hover:underline">
        Back to dashboard
      </Link>
    </div>
  );
}
