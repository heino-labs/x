import { useId } from 'react'
import { Bot, Boxes, CheckCircle2, Code2, ShieldCheck, Sparkles, Star } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

const FLOAT = 'animate-float motion-reduce:animate-none'

/**
 * Decorative auth-shell illustration: a SKILL.md card in the HT PLUS brand
 * colours, surrounded by the registry signals that travel with a skill
 * (security scan, namespace, rating, install command and connected agents).
 *
 * Inline SVG drawn with theme tokens, so one asset serves light and dark mode.
 */
export function SkillArt({ className }: { className?: string }) {
    const uid = useId().replace(/:/g, '')
    const brand = `skill-art-brand-${uid}`
    const blue = `skill-art-blue-${uid}`
    const amber = `skill-art-amber-${uid}`
    const glow = `skill-art-glow-${uid}`
    const shadow = `skill-art-shadow-${uid}`
    const chipShadow = `skill-art-chip-shadow-${uid}`
    const cardClip = `skill-art-card-clip-${uid}`

    const card = { x: 195, y: 96, w: 250, h: 310, r: 22 }

    return (
        <svg
            viewBox="0 0 640 480"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={cn('h-full w-full overflow-visible', className)}
            aria-hidden="true"
            data-testid="login-skill-art"
        >
            <defs>
                <linearGradient id={brand} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#3b82f6" />
                    <stop offset="0.5" stopColor="#8b5cf6" />
                    <stop offset="1" stopColor="#f59e0b" />
                </linearGradient>
                <linearGradient id={blue} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#60a5fa" />
                    <stop offset="1" stopColor="#1d4ed8" />
                </linearGradient>
                <linearGradient id={amber} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#fcd34d" />
                    <stop offset="1" stopColor="#ea580c" />
                </linearGradient>
                <radialGradient id={glow} cx="0.5" cy="0.5" r="0.5">
                    <stop offset="0" className="[stop-color:hsl(var(--primary))]" stopOpacity="0.22" />
                    <stop offset="1" className="[stop-color:hsl(var(--primary))]" stopOpacity="0" />
                </radialGradient>
                <filter id={shadow} x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="18" stdDeviation="18" className="[flood-color:hsl(var(--foreground))]" floodOpacity="0.16" />
                </filter>
                <filter id={chipShadow} x="-30%" y="-50%" width="160%" height="200%">
                    <feDropShadow dx="0" dy="6" stdDeviation="8" className="[flood-color:hsl(var(--foreground))]" floodOpacity="0.14" />
                </filter>
                <clipPath id={cardClip}>
                    <rect x={card.x} y={card.y} width={card.w} height={card.h} rx={card.r} />
                </clipPath>
            </defs>

            {/* Ambient glow and slow orbit. */}
            <circle cx="320" cy="250" r="230" fill={`url(#${glow})`} />
            <g className="landing-spin origin-center [transform-box:fill-box] motion-reduce:[animation:none]">
                <circle
                    cx="320"
                    cy="250"
                    r="205"
                    className="stroke-border"
                    strokeWidth="1.5"
                    strokeDasharray="2 10"
                    strokeLinecap="round"
                />
                <circle cx="320" cy="45" r="5" fill={`url(#${blue})`} />
                <circle cx="525" cy="250" r="4" fill={`url(#${amber})`} />
            </g>
            <circle cx="320" cy="250" r="160" className="stroke-border/70" strokeWidth="1" />

            {/* Previous versions stacked behind the current one. */}
            <g transform={`rotate(-10 320 251)`} opacity="0.55">
                <rect {...rectOf(card)} className="fill-card stroke-border" strokeWidth="1.5" />
            </g>
            <g transform={`rotate(6 320 251) translate(14 -6)`} opacity="0.8">
                <rect {...rectOf(card)} className="fill-card stroke-border" strokeWidth="1.5" />
                <rect x={card.x + 20} y={card.y + 24} width="70" height="8" rx="4" className="fill-muted" />
            </g>

            {/* Current SKILL.md card. */}
            <g filter={`url(#${shadow})`}>
                <rect {...rectOf(card)} className="fill-card stroke-border" strokeWidth="1.5" />
            </g>
            <g clipPath={`url(#${cardClip})`}>
                <rect x={card.x} y={card.y} width={card.w} height="6" fill={`url(#${brand})`} />
            </g>

            {/* Header: brand mark, file name, version. */}
            <rect x="215" y="120" width="30" height="30" rx="9" fill={`url(#${blue})`} />
            <path d="M223 128 L230 133 V143 L223 138 Z" fill="white" opacity="0.95" />
            <path d="M237 128 L230 133 V143 L237 138 Z" fill="#fcd34d" />
            <text x="255" y="141" className="fill-foreground font-mono" style={{ fontSize: 16, fontWeight: 700 }}>
                SKILL.md
            </text>
            <rect x="371" y="122" width="56" height="24" rx="12" className="fill-primary/10" />
            <text x="399" y="138" textAnchor="middle" className="fill-primary font-mono" style={{ fontSize: 11, fontWeight: 700 }}>
                v1.0.0
            </text>
            <line x1="215" y1="166" x2="425" y2="166" className="stroke-border" strokeWidth="1" />

            {/* Frontmatter. */}
            <g className="font-mono" style={{ fontSize: 12 }}>
                <text x="215" y="190" className="fill-muted-foreground">
                    ---
                </text>
                <text x="215" y="210">
                    <tspan className="fill-primary">name:</tspan>
                    <tspan className="fill-foreground"> code-review</tspan>
                </text>
                <text x="215" y="230">
                    <tspan className="fill-primary">version:</tspan>
                    <tspan className="fill-foreground"> 1.0.0</tspan>
                </text>
                <text x="215" y="250" className="fill-primary">
                    tags:
                </text>
                <rect x="258" y="238" width="52" height="17" rx="8.5" className="fill-sky-500/15" />
                <text x="284" y="250" textAnchor="middle" className="fill-sky-600 dark:fill-sky-300" style={{ fontSize: 10 }}>
                    review
                </text>
                <rect x="315" y="238" width="34" height="17" rx="8.5" className="fill-amber-500/15" />
                <text x="332" y="250" textAnchor="middle" className="fill-amber-600 dark:fill-amber-300" style={{ fontSize: 10 }}>
                    git
                </text>
                <text x="215" y="272" className="fill-muted-foreground">
                    ---
                </text>
                <text x="215" y="300" className="fill-foreground" style={{ fontWeight: 700 }}>
                    ## Steps
                </text>
            </g>

            {/* Checklist. */}
            {[
                { y: 322, w: 150 },
                { y: 346, w: 118 },
                { y: 370, w: 168 },
            ].map(row => (
                <g key={row.y}>
                    <CheckCircle2 x={215} y={row.y - 8} width={16} height={16} className="text-emerald-500" strokeWidth={2.25} />
                    <rect x="240" y={row.y - 4} width={row.w} height="8" rx="4" className="fill-muted" />
                </g>
            ))}

            {/* Rating badge. */}
            <g className={FLOAT} style={{ animationDelay: '-1.2s' }}>
                <g filter={`url(#${chipShadow})`}>
                    <rect x="406" y="64" width="84" height="38" rx="19" className="fill-card stroke-border" strokeWidth="1.25" />
                </g>
                <Star x={420} y={74} width={17} height={17} className="fill-amber-400 text-amber-400" />
                <text x="444" y="88" className="fill-foreground font-mono" style={{ fontSize: 13, fontWeight: 700 }}>
                    4.9
                </text>
            </g>

            {/* Security scan badge. */}
            <g className={FLOAT} style={{ animationDelay: '-3s' }}>
                <g filter={`url(#${chipShadow})`}>
                    <rect x="78" y="196" width="136" height="40" rx="12" className="fill-card stroke-border" strokeWidth="1.25" />
                </g>
                <rect x="88" y="204" width="24" height="24" rx="7" className="fill-emerald-500/15" />
                <ShieldCheck x={92} y={208} width={16} height={16} className="text-emerald-600 dark:text-emerald-400" strokeWidth={2.25} />
                <text x="120" y="221" className="fill-foreground font-mono" style={{ fontSize: 11.5, fontWeight: 600 }}>
                    scan passed
                </text>
            </g>

            {/* Namespace badge. */}
            <g className={FLOAT} style={{ animationDelay: '-4.4s' }}>
                <g filter={`url(#${chipShadow})`}>
                    <rect x="426" y="276" width="118" height="40" rx="12" className="fill-card stroke-border" strokeWidth="1.25" />
                </g>
                <rect x="436" y="284" width="24" height="24" rx="7" className="fill-primary/10" />
                <Boxes x={440} y={288} width={16} height={16} className="text-primary" strokeWidth={2.25} />
                <text x="468" y="301" className="fill-foreground font-mono" style={{ fontSize: 12, fontWeight: 600 }}>
                    @global
                </text>
            </g>

            {/* Install command. */}
            <g className={FLOAT} style={{ animationDelay: '-2.2s' }}>
                <g filter={`url(#${chipShadow})`}>
                    <rect
                        x="62"
                        y="388"
                        width="252"
                        height="44"
                        rx="12"
                        className="fill-neutral-900 stroke-neutral-800 dark:fill-neutral-950 dark:stroke-neutral-700"
                        strokeWidth="1.25"
                    />
                </g>
                <circle cx="80" cy="402" r="3" className="fill-rose-400" />
                <circle cx="90" cy="402" r="3" className="fill-amber-400" />
                <circle cx="100" cy="402" r="3" className="fill-emerald-400" />
                <text x="78" y="422" className="font-mono" style={{ fontSize: 11.5 }}>
                    <tspan className="fill-emerald-400">$</tspan>
                    <tspan className="fill-neutral-100"> skillhub install </tspan>
                    <tspan className="fill-sky-300">code-review</tspan>
                </text>
                <rect
                    x="296"
                    y="412"
                    width="7"
                    height="13"
                    rx="1"
                    className="landing-caret fill-neutral-300 motion-reduce:[animation:none]"
                />
            </g>

            {/* Connected agents. */}
            <g className={FLOAT} style={{ animationDelay: '-5s' }}>
                {[
                    { cx: 430, fill: `url(#${blue})`, Icon: Bot },
                    { cx: 462, fill: `url(#${amber})`, Icon: Sparkles },
                    { cx: 494, fill: undefined, Icon: Code2 },
                ].map(({ cx, fill, Icon }) => (
                    <g key={cx}>
                        <circle cx={cx} cy="412" r="21" className="stroke-card" strokeWidth="4" />
                        <circle
                            cx={cx}
                            cy="412"
                            r="19"
                            fill={fill}
                            className={cn(!fill && 'fill-emerald-500')}
                            filter={`url(#${chipShadow})`}
                        />
                        <Icon x={cx - 9} y={403} width={18} height={18} className="text-white" strokeWidth={2.25} />
                    </g>
                ))}
            </g>
            <path
                d="M445 391 C 456 372, 460 356, 450 338"
                className="landing-flow-line stroke-primary/50 motion-reduce:[animation:none]"
                strokeWidth="1.5"
                strokeLinecap="round"
            />

            {/* Sparkles. */}
            <path d="M150 120 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z" fill={`url(#${amber})`} opacity="0.85" />
            <path d="M548 190 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" fill={`url(#${blue})`} opacity="0.8" />
            <path d="M560 420 l2.5 6 l6 2.5 l-6 2.5 l-2.5 6 l-2.5 -6 l-6 -2.5 l6 -2.5 Z" className="fill-primary/60" />
        </svg>
    )
}

function rectOf(card: { x: number; y: number; w: number; h: number; r: number }) {
    return { x: card.x, y: card.y, width: card.w, height: card.h, rx: card.r }
}
