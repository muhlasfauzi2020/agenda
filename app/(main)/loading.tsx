export default function MainLoading() {
  return (
    <div className="min-h-screen px-4 md:px-6 pt-5 pb-8 space-y-4">
      <div className="h-14 rounded-2xl bg-white border border-surface-100 px-4 flex items-center justify-between">
        <div className="h-5 w-32 rounded-lg bg-surface-100" />
        <div className="h-8 w-24 rounded-xl bg-surface-100" />
      </div>

      <div className="grid grid-cols-3 gap-3 md:gap-4">
        <div className="card h-24 bg-white" />
        <div className="card h-24 bg-white" />
        <div className="card h-24 bg-white" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-3">
          <div className="card h-28 bg-white" />
          <div className="card h-28 bg-white" />
          <div className="card h-28 bg-white" />
        </div>
        <div className="card h-56 bg-white" />
      </div>
    </div>
  );
}
