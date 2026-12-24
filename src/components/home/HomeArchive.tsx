import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';

export type Operator = {
    slug: string;
    name: string;
    logo: string;
};

const FACTS = [
    ['Score', 'Not yet scored'],
    ['Rank', 'Not ranked'],
    ['Licence', 'Licence not yet confirmed'],
] as const;

const CHECKS = [
    'Find the licence number and regulator in the site footer.',
    "Look the number up on the regulator's own register, not a link on the casino's site.",
    'Confirm the company in the terms matches the register, and that your domain is listed.',
    'Check how withdrawals, verification and complaints work before you deposit.',
    'Keep a dated screenshot of what you found.',
];

function letterFor(name: string) {
    return name.replace(/[^A-Za-z0-9]/g, '').charAt(0).toUpperCase() || '#';
}

export default function HomeArchive({ operators }: { operators: Operator[] }) {
    const [picks, setPicks] = useState<string[]>([]);
    const [calcOpen, setCalcOpen] = useState(false);
    const [checkOpen, setCheckOpen] = useState(false);
    const [checked, setChecked] = useState<boolean[]>(() => CHECKS.map(() => false));
    const [typed, setTyped] = useState('0');
    const [acc, setAcc] = useState(0);
    const [op, setOp] = useState<string | null>(null);
    const [fresh, setFresh] = useState(true);

    const selected = useMemo(
        () => picks.map((slug) => operators.find((item) => item.slug === slug)).filter(Boolean) as Operator[],
        [operators, picks],
    );

    const togglePick = (slug: string, on: boolean) => {
        setPicks((current) => {
            if (!on) return current.filter((item) => item !== slug);
            if (current.includes(slug)) return current;
            if (current.length === 2) return [current[1], slug];
            return [...current, slug];
        });
    };

    const pressKey = (key: string) => {
        if (key === 'C') {
            setTyped('0');
            setAcc(0);
            setOp(null);
            setFresh(true);
            return;
        }
        if ('0123456789'.includes(key)) {
            const next = fresh ? key : `${typed}${key}`.slice(0, 12);
            setTyped(next);
            setFresh(false);
            if (next.includes('888')) document.dispatchEvent(new CustomEvent('aba-burst'));
            return;
        }
        const value = Number(typed || 0);
        let nextAcc = acc;
        if (op && !fresh) {
            if (op === '+') nextAcc = acc + value;
            if (op === '−') nextAcc = acc - value;
            if (op === '×') nextAcc = acc * value;
            if (op === '÷') nextAcc = value === 0 ? acc : acc / value;
        } else {
            nextAcc = value;
        }
        setAcc(nextAcc);
        setTyped(String(nextAcc));
        setOp(key === '=' ? null : key);
        setFresh(true);
    };

    return (
        <div className="aba-home-ui">
            <section className="aba-archive" id="rank" aria-labelledby="top-rated-online-casino-reviews-for-malaysian-players-h2">
                <h2 id="top-rated-online-casino-reviews-for-malaysian-players-h2">
                    Top-Rated Online Casino Reviews for Malaysian Players
                </h2>
                <p>
                    Scores need a dated test behind them, and we haven't run those tests yet. So the list below is
                    alphabetical, not ranked, and every score reads 'not yet scored'.
                </p>
                <p className="aba-archive__caption">Casino reviews, in alphabetical order</p>
                <ul className="aba-op-list">
                    {operators.map((opItem) => (
                        <li
                            key={opItem.slug}
                            className="aba-op-row"
                            data-state={picks.includes(opItem.slug) ? 'selected' : undefined}
                        >
                            <span className="aba-az">{letterFor(opItem.name)}</span>
                            <a className="aba-op" href={`/casino/${opItem.slug}`}>
                                <img src={opItem.logo} alt="" width={150} height={60} loading="lazy" />
                                <span>{opItem.name}</span>
                            </a>
                            <Badge variant="secondary">Not yet scored</Badge>
                            <label className="aba-op-compare">
                                <Checkbox
                                    checked={picks.includes(opItem.slug)}
                                    onCheckedChange={(value) => togglePick(opItem.slug, value === true)}
                                    aria-label={`Select ${opItem.name}`}
                                />
                                <span>Compare</span>
                            </label>
                            <Button
                                nativeButton={false}
                                variant="outline"
                                size="sm"
                                render={<a href={`/casino/${opItem.slug}`} />}
                            >
                                Read review
                            </Button>
                        </li>
                    ))}
                </ul>
                <p>
                    Check the current offer and restrictions on each operator's own site. Terms change. Check them in the
                    cashier before you deposit a single ringgit.
                </p>
                <p>
                    Affiliate disclosure: we may earn a commission if you sign up through some links here. It doesn't
                    change how we score operators. We don't run a casino or take bets, and we're not affiliated with 888
                    Holdings Plc or 888 Casino.
                </p>
            </section>

            <section className="aba-book" id="book" aria-label="Compare">
                <h2>Compare two casino files</h2>
                {selected.length < 2 ? (
                    <Empty className="aba-compare-empty">
                        <EmptyHeader>
                            <EmptyTitle>Choose two casino files</EmptyTitle>
                            <EmptyDescription>
                                Tick two rows in the archive. The comparison stays empty until both files are chosen.
                            </EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                ) : (
                    <div className="aba-compare-grid">
                        {selected.map((item) => (
                            <Card key={item.slug}>
                                <CardHeader>
                                    <img src={item.logo} alt="" width={150} height={60} />
                                    <CardTitle>{item.name}</CardTitle>
                                    <CardDescription>Not yet scored</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <dl className="aba-compare-facts">
                                        {FACTS.map(([label, value]) => (
                                            <div key={label}>
                                                <dt>{label}</dt>
                                                <dd>{value}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                    <Button nativeButton={false} render={<a href={`/casino/${item.slug}`} />}>
                                        Read review
                                    </Button>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
                <button
                    type="button"
                    className="aba-book__pencil"
                    id="aba-pencil"
                    aria-label="Flip pencil"
                    onClick={() => document.dispatchEvent(new CustomEvent('aba-book-pencil'))}
                >
                    ✎
                </button>
            </section>

            {picks.length === 2 ? (
                <div className="aba-compare-bar" role="status">
                    <span>
                        {selected[0]?.name} · {selected[1]?.name}
                    </span>
                    <Button nativeButton={false} size="sm" render={<a href="#book" />}>
                        Compare two casino files
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setPicks([])}>
                        Clear
                    </Button>
                </div>
            ) : null}

            <section className="aba-tools" id="cards" aria-label="Collection">
                <h2>Archive tools</h2>
                <div className="aba-tools__grid">
                    <Card>
                        <CardHeader>
                            <CardTitle>Wallet</CardTitle>
                            <CardDescription>See our e-wallet page for Touch 'n Go, GrabPay and Boost.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button nativeButton={false} render={<a href="/ewallet" />}>
                                Open e-Wallet
                            </Button>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Calculator</CardTitle>
                            <CardDescription>A local toy calculator. It does not estimate bonuses or payouts.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button type="button" onClick={() => setCalcOpen(true)}>
                                Open calculator
                            </Button>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Checklist</CardTitle>
                            <CardDescription>Find the licence number and regulator in the site footer.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="aba-tools__actions">
                                <Button type="button" variant="outline" onClick={() => setCheckOpen(true)}>
                                    Open checklist
                                </Button>
                                <Button nativeButton={false} variant="ghost" render={<a href="/how-we-rate" />}>
                                    How we rate
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </section>

            <Dialog open={calcOpen} onOpenChange={setCalcOpen}>
                <DialogContent className="aba-tool-dialog">
                    <DialogHeader>
                        <DialogTitle>Calculator</DialogTitle>
                        <DialogDescription>A local toy calculator. It does not estimate bonuses or payouts.</DialogDescription>
                    </DialogHeader>
                    <output className="aba-calc-out">{typed}</output>
                    <div className="aba-calc-keys">
                        {['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', 'C', '0', '=', '+'].map((key) => (
                            <Button key={key} type="button" variant="secondary" onClick={() => pressKey(key)}>
                                {key}
                            </Button>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={checkOpen} onOpenChange={setCheckOpen}>
                <DialogContent className="aba-tool-dialog">
                    <DialogHeader>
                        <DialogTitle>888reviews's safety checklist</DialogTitle>
                        <DialogDescription>Find the licence number and regulator in the site footer.</DialogDescription>
                    </DialogHeader>
                    <ul className="aba-check-list">
                        {CHECKS.map((label, index) => (
                            <li key={label}>
                                <Checkbox
                                    checked={checked[index]}
                                    onCheckedChange={(value) =>
                                        setChecked((current) => current.map((item, i) => (i === index ? value === true : item)))
                                    }
                                    aria-label={label}
                                />
                                <span>{label}</span>
                            </li>
                        ))}
                    </ul>
                    <Button nativeButton={false} render={<a href="/how-we-rate" />}>
                        How we rate
                    </Button>
                </DialogContent>
            </Dialog>
        </div>
    );
}
