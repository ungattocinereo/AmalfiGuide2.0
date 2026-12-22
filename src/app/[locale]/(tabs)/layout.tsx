import { LemonButton, TabBar, TopBar } from "@/components/guide/shell";
import { TabView } from "@/components/guide/tab-view";

/** The app shell shared by the five tabs: top bar, the screen, tab bar. */
export default function TabsLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="g-app">
            <main id="guide-content" className="g-view">
                <TopBar />
                <TabView />
                {children}
            </main>
            <LemonButton />
            <TabBar />
        </div>
    );
}
