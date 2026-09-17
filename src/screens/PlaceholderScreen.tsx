export default function PlaceholderScreen({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full p-8" style={{ color: '#698199' }}>
      <div className="w-16 h-16 bg-[#1a2333] rounded-full flex items-center justify-center mb-4 border border-[#2a374c]">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path></svg>
      </div>
      <h2 className="text-xl font-semibold text-white mb-2">{title}</h2>
      <p className="text-sm text-center max-w-md">
        This module is currently under development. Its features and functionality will be available in the next release cycle.
      </p>
    </div>
  )
}
