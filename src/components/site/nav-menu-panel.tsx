import { IconArrowRight } from "@tabler/icons-react";
import Link from "next/link";
import type { NavLink } from "@/content/site";

type NavMenuPanelProps = {
  id: string;
  open: boolean;
  links: NavLink[];
  footer: { href: string; label: string; note: string };
  onNavigate: () => void;
};

export function NavMenuPanel({ id, open, links, footer, onNavigate }: NavMenuPanelProps) {
  return (
    <div id={id} className="navmenu" data-open={open || undefined} inert={!open}>
      <div className="navmenu__grid">
        {links.map(({ href, title, description, icon: Icon }) => (
          <Link key={href} href={href} className="navmenu__item" onClick={onNavigate}>
            <span className="navmenu__ico">
              <Icon className="ti" size={16} aria-hidden />
            </span>
            <span>
              <b>{title}</b>
              <small>{description}</small>
            </span>
          </Link>
        ))}
      </div>
      <Link href={footer.href} className="navmenu__foot" onClick={onNavigate}>
        <span>
          <b>{footer.label}</b>
          <small>{footer.note}</small>
        </span>
        <IconArrowRight className="ti" size={16} aria-hidden />
      </Link>
    </div>
  );
}
