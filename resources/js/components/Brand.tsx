export default function Brand({ subtitle }: { subtitle: string }) {
    return (
        <span className="brand">
            <img className="brand-logo" src="/img/brand/asg-icon.png" alt="ASG" />
            <span>
                <span className="brand-text">ASG Logistics</span>
                <small>{subtitle}</small>
            </span>
        </span>
    );
}
