import { brandOf } from '../data/suppliers';

interface SupplierLogoProps {
    readonly supplier: string;
    readonly size?: 'sm' | 'md';
}

/** Always on white: several logos are dark on a transparent ground. The name stands next to it, so it has no alt text. */
export function SupplierLogo({ supplier, size = 'md' }: SupplierLogoProps) {
    return (
        <img
            src={brandOf(supplier).logo}
            alt=""
            className={`shrink-0 bg-[#fff] object-contain p-0.5 ${size === 'sm' ? 'size-5 rounded' : 'size-8 rounded-md'}`}
        />
    );
}
