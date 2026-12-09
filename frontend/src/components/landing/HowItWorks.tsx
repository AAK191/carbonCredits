const STEPS = [
  {
    title: 'Measure & Document',
    body: 'Log baseline and current emissions data and upload tamper-evident proof, with a SHA-256 fingerprint for every file.',
  },
  {
    title: 'Connect with Accredited VVBs',
    body: 'Match your project with independent third-party verification bodies and share your evidence package with them.',
  },
  {
    title: 'Independent Verification & Registry Issuance',
    body: 'The VVB audits the project on its own terms. Approved projects receive official credits from the registry, such as Verra.',
  },
  {
    title: 'Trade Credits',
    body: 'Connect with verified corporate buyers to sell credits that the registry has issued.',
  },
];

export function HowItWorks() {
  return (
    <section className="space-y-8">
      <div className="max-w-3xl space-y-3">
        <h2 className="text-3xl font-bold text-brand-ink">How CarbonBridge works</h2>
        <p className="text-slate-600">
          CarbonBridge helps you organize evidence and coordinate with independent verifiers. It does not issue
          credits or decide whether a project is approved. Those decisions belong to the VVB and the registry.
        </p>
      </div>
      <ol className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-brand-emerald">Step {i + 1}</p>
            <h3 className="mt-2 font-semibold text-brand-ink">{step.title}</h3>
            <p className="mt-2 text-sm text-slate-600">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}