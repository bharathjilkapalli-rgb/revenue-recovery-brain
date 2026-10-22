import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { RecoveryProvider } from '@/lib/store/recoveryContext';
import { Sidebar } from '@/components/layout/Sidebar';
import { Navbar } from '@/components/layout/Navbar';
import { CaseInvestigationModal } from '@/components/cases/CaseInvestigationModal';
import { RecoverySuccessModal } from '@/components/cases/RecoverySuccessModal';
import { CustomerExperienceModal } from '@/components/customer/CustomerExperienceModal';
import { PaymentFailureSimulatorModal } from '@/components/simulator/PaymentFailureSimulatorModal';
import { GuidedTourModal } from '@/components/tour/GuidedTourModal';
import { LeakRemediationWizard } from '@/components/dashboard/LeakRemediationWizard';
import { MetricExplainabilityModal } from '@/components/dashboard/MetricExplainabilityModal';
import { RazorpayConnectionModal } from '@/components/onboarding/RazorpayConnectionModal';
import { AuditLogModal } from '@/components/audit/AuditLogModal';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'Revenue Recovery Brain | Razorpay AI Autonomous Recovery',
  description:
    'An autonomous multi-agent AI system that turns failed payments into intelligent recovery opportunities for merchants.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${mono.variable} font-sans bg-[#050b14] text-slate-100 min-h-screen flex antialiased selection:bg-blue-500/30 selection:text-blue-200`}>
        <RecoveryProvider>
          {/* Static Sidebar Navigation */}
          <Sidebar />

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col min-w-0 pl-64">
            <Navbar />
            <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
              {children}
            </main>
          </div>

          {/* Global Interactive Modals & Suites */}
          <CaseInvestigationModal />
          <RecoverySuccessModal />
          <CustomerExperienceModal />
          <PaymentFailureSimulatorModal />
          <GuidedTourModal />
          <LeakRemediationWizard />
          <MetricExplainabilityModal />
          <RazorpayConnectionModal />
          <AuditLogModal />
        </RecoveryProvider>
      </body>
    </html>
  );
}
