import { brandOf } from '../data/suppliers';

interface SupplierLogoProps {
    readonly supplier: string;
    readonly size?: 'sm' | 'md';
}

/** Always on white: several logos are dark on a transparent ground. The name stands next to it, so it has no alt text. */
export function SupplierLogo({ supplier, size = 'md' }: SupplierLogoProps) {
    const { logo } = brandOf(supplier);
    const shape = size === 'sm' ? 'size-5 rounded' : 'size-8 rounded-md';

    if (logo === null) {
        return (
            <span aria-hidden className={`flex shrink-0 items-center justify-center border border-border text-xs text-text-muted ${shape}`}>
                {supplier.slice(0, 1).toUpperCase()}
            </span>
        );
    }

    return <img src={logo} alt="" className={`shrink-0 bg-[#fff] object-contain p-0.5 ${shape}`} />;
}
