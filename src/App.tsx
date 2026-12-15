import { AppShell } from './components/AppShell';
import { CreditWalletPage } from './components/CreditWalletPage';
import { LandingPage } from './components/LandingPage';
import { MarketplacePage } from './components/MarketplacePage';
import { MentorDeskPage } from './components/MentorDeskPage';
import { MySessionsPage } from './components/MySessionsPage';
import { SkillSwapProvider, useSkillSwap } from './context/SkillSwapContext';

function ActivePageView() {
  const { activePage } = useSkillSwap();

  switch (activePage) {
    case 'home':
      return <LandingPage />;
    case 'marketplace':
      return <MarketplacePage />;
    case 'wallet':
      return <CreditWalletPage />;
    case 'sessions':
      return <MySessionsPage />;
    case 'mentor':
      return <MentorDeskPage />;
    default:
      return <LandingPage />;
  }
}

export default function App() {
  return (
    <SkillSwapProvider>
      <AppShell>
        <ActivePageView />
      </AppShell>
    </SkillSwapProvider>
  );
}
