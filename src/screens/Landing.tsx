import { useState, useEffect } from 'react'
import { ArrowRight, Landmark, Activity, CheckCircle, Shield, Briefcase } from 'lucide-react'

const slides = [
  {
    title: "Modernize Your Loan Origination",
    subtitle: "Streamline application intake, automate underwriting, and accelerate disbursements.",
    icon: Landmark
  },
  {
    title: "Real-Time Credit Analysis",
    subtitle: "Integrate seamlessly with credit bureaus to pull real-time reports.",
    icon: Activity
  },
  {
    title: "AI-Powered Underwriting",
    subtitle: "Make faster, smarter lending decisions with integrated machine learning models.",
    icon: Shield
  },
  {
    title: "Configurable Loan Products",
    subtitle: "Easily adjust limits, rates, and criteria for various loan types.",
    icon: Briefcase
  },
  {
    title: "Seamless Disbursal Workflow",
    subtitle: "Approve and disburse funds with comprehensive audit trails and MIS reporting.",
    icon: CheckCircle
  }
]

export default function Landing({ onNavigateToAuth }: { onNavigateToAuth: (mode: 'login' | 'signup') => void }) {
  const [currentSlide, setCurrentSlide] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length)
    }, 4000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="min-h-screen bg-[#08090d] text-white flex flex-col font-sans">
      <nav className="flex items-center justify-between px-8 py-6 border-b border-[#1a2333]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#1c9be8] rounded flex items-center justify-center">
            <Landmark size={20} color="#fff" />
          </div>
          <span className="font-semibold text-lg hidden md:block">Loan Origination System (LOS)</span>
          <span className="font-semibold text-lg md:hidden">LOS</span>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => onNavigateToAuth('login')}
            className="px-4 py-2 text-sm font-medium hover:text-[#1c9be8] transition-colors"
          >
            Staff Login
          </button>
          <button 
            onClick={() => onNavigateToAuth('signup')}
            className="px-4 py-2 text-sm font-medium bg-[#1c9be8] rounded hover:bg-[#1580c4] transition-colors"
          >
            Admin Login
          </button>
        </div>
      </nav>

      <main className="flex-1 flex flex-col text-center px-4 relative overflow-hidden">
        <div className="flex-1 relative">
          {slides.map((slide, idx) => {
            const Icon = slide.icon
            const isActive = idx === currentSlide
            return (
              <div
                key={idx}
                className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-700 ease-in-out px-4 pb-16 ${
                  isActive ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-8 pointer-events-none'
                }`}
              >
                <div className="w-20 h-20 bg-[#1c9be8] bg-opacity-20 rounded-full flex items-center justify-center mb-8 border border-[#1c9be8] border-opacity-30">
                  <Icon size={40} className="text-[#1c9be8]" />
                </div>
                <h1 className="text-4xl md:text-5xl font-bold mb-6 max-w-3xl leading-tight">
                  {slide.title}
                </h1>
                <p className="text-[#8c9bab] text-base md:text-lg max-w-2xl mb-10">
                  {slide.subtitle}
                </p>
                <button
                  onClick={() => onNavigateToAuth('signup')}
                  className="flex items-center gap-2 px-6 py-3 bg-[#1c9be8] hover:bg-[#1580c4] rounded text-base font-medium transition-colors"
                >
                  Start Origination <ArrowRight size={18} />
                </button>
              </div>
            )
          })}
        </div>

        <div className="flex justify-center gap-3 py-6 shrink-0">
          {slides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlide(idx)}
              className={`w-2.5 h-2.5 rounded-full transition-colors ${
                idx === currentSlide ? 'bg-[#1c9be8]' : 'bg-[#1a2333] hover:bg-[#2a374c]'
              }`}
            />
          ))}
        </div>
      </main>
    </div>
  )
}
