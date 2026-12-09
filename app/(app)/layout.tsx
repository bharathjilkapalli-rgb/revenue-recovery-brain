import { RecoveryProvider } from '@/lib/store/recoveryContext';
import { BootGate } from '@/components/layout/BootGate';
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

/** Signed-in application shell: navigation, global state and shared modals. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RecoveryProvider>
      <BootGate>
        <div className="flex min-h-screen">
          <Sidebar />

          <div className="flex-1 flex flex-col min-w-0 pl-64">
            <Navbar />
            <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">{children}</main>
          </div>

          <CaseInvestigationModal />
          <RecoverySuccessModal />
          <CustomerExperienceModal />
          <PaymentFailureSimulatorModal />
          <GuidedTourModal />
          <LeakRemediationWizard />
          <MetricExplainabilityModal />
          <RazorpayConnectionModal />
          <AuditLogModal />
        </div>
      </BootGate>
    </RecoveryProvider>
  );
}
