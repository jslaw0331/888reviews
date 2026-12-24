import { useEffect, useMemo, useState } from 'react';
import { MenuIcon, SearchIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import {
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
    navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { TooltipProvider } from '@/components/ui/tooltip';
import { GAME_NAV, MORE_NAV, PRIMARY_NAV, SHEET_NAV, type SearchItem } from './nav';

export default function SiteHeader({ searchIndex }: { searchIndex: SearchItem[] }) {
    const [searchOpen, setSearchOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setSearchOpen(true);
            }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
        };
    }, []);

    useEffect(() => {
        const onScroll = () => {
            setScrolled(window.scrollY > 36);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
        };
    }, []);

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();
        return searchIndex
            .filter((item) => !q || item.title.toLowerCase().includes(q) || item.href.toLowerCase().includes(q))
            .slice(0, 16);
    }, [query, searchIndex]);

    return (
        <TooltipProvider>
            <header className={`aba-chrome aba-chrome-header${scrolled ? ' is-scrolled' : ''}`}>
                <div className="aba-chrome-header__inner">
                    <a href="/" className="aba-chrome-logo" aria-label="888 REVIEWS">
                        <img
                            src="/assets/img/888review-siteicon.webp"
                            alt="888 REVIEWS"
                            width={270}
                            height={270}
                            decoding="async"
                            fetchPriority="high"
                        />
                    </a>

                    <NavigationMenu className="aba-chrome-nav" align="start">
                        <NavigationMenuList>
                            {PRIMARY_NAV.map((item) => (
                                <NavigationMenuItem key={item.href}>
                                    <NavigationMenuLink
                                        href={item.href}
                                        className={navigationMenuTriggerStyle()}
                                    >
                                        {item.label}
                                    </NavigationMenuLink>
                                </NavigationMenuItem>
                            ))}
                            <NavigationMenuItem>
                                <NavigationMenuTrigger>Games</NavigationMenuTrigger>
                                <NavigationMenuContent>
                                    <ul className="aba-chrome-games">
                                        {GAME_NAV.map((item) => (
                                            <li key={item.href}>
                                                <NavigationMenuLink href={item.href}>{item.label}</NavigationMenuLink>
                                            </li>
                                        ))}
                                    </ul>
                                </NavigationMenuContent>
                            </NavigationMenuItem>
                            {MORE_NAV.filter((item) => item.href === '/guides' || item.href === '/news').map((item) => (
                                <NavigationMenuItem key={item.href}>
                                    <NavigationMenuLink
                                        href={item.href}
                                        className={navigationMenuTriggerStyle()}
                                    >
                                        {item.label}
                                    </NavigationMenuLink>
                                </NavigationMenuItem>
                            ))}
                            <NavigationMenuItem>
                                <NavigationMenuTrigger>More</NavigationMenuTrigger>
                                <NavigationMenuContent>
                                    <ul className="aba-chrome-games">
                                        {MORE_NAV.filter((item) => item.href !== '/guides' && item.href !== '/news').map(
                                            (item) => (
                                                <li key={item.href}>
                                                    <NavigationMenuLink href={item.href}>{item.label}</NavigationMenuLink>
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                </NavigationMenuContent>
                            </NavigationMenuItem>
                        </NavigationMenuList>
                    </NavigationMenu>

                    <div className="aba-chrome-actions">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="aba-chrome-icon"
                            aria-label="Search"
                            onClick={() => setSearchOpen(true)}
                        >
                            <SearchIcon />
                        </Button>
                        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                            <SheetTrigger
                                render={
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="aba-chrome-icon aba-chrome-menu-btn"
                                        aria-label="Open menu"
                                    />
                                }
                            >
                                <MenuIcon />
                            </SheetTrigger>
                            <SheetContent side="right" className="aba-chrome-sheet">
                                <SheetHeader>
                                    <SheetTitle>Menu</SheetTitle>
                                    <SheetDescription>888reviews pages</SheetDescription>
                                </SheetHeader>
                                <nav className="aba-chrome-sheet__nav" aria-label="Primary">
                                    {SHEET_NAV.map((item) => (
                                        <a key={`${item.href}-${item.label}`} href={item.href} onClick={() => setMenuOpen(false)}>
                                            {item.label}
                                        </a>
                                    ))}
                                </nav>
                                <Button nativeButton={false} render={<a href="/bonus" />}>
                                    Browse bonuses
                                </Button>
                            </SheetContent>
                        </Sheet>
                    </div>
                </div>
            </header>

            <CommandDialog
                open={searchOpen}
                onOpenChange={setSearchOpen}
                title="Search"
                description="Search pages and casinos"
            >
                <Command>
                    <CommandInput
                        placeholder="Search pages and casinos"
                        value={query}
                        onValueChange={setQuery}
                    />
                    <CommandList>
                        <CommandEmpty>No matching pages.</CommandEmpty>
                        <CommandGroup heading="Pages and casinos">
                            {results.map((item) => (
                                <CommandItem
                                    key={item.href}
                                    value={`${item.title} ${item.href} ${item.kind}`}
                                    onSelect={() => {
                                        window.location.href = item.href;
                                    }}
                                >
                                    <span>{item.title}</span>
                                    <small>{item.kind}</small>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </CommandDialog>
        </TooltipProvider>
    );
}
