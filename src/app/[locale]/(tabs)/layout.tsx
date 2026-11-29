import { LemonButton, TabBar, TopBar } from "@/components/guide/shell";

/** The app shell shared by the five tabs: top bar, the screen, tab bar. */
export default function TabsLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="g-app">
            <main id="guide-content" className="g-view">
                <TopBar />
                {children}
            </main>
            <LemonButton />
            <TabBar />
        </div>
    );
}
