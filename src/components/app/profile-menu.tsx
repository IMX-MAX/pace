"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { signOut } from "@/app/actions/auth";
import { IconLogout, IconMoonFilled, IconSettings, IconUsers, IconSelector, IconCommand } from "@/lib/icons";
import { toggleTheme } from "@/lib/theme";
import { useFocusInside, usePopover } from "@/lib/use-popover";
import { openSearch } from "./command-palette";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** The badge at the foot of the sidebar; opens settings, theme and sign out. */
export function ProfileMenu({ userName, orgName, email }: { userName: string; orgName: string; email: string }) {
  const { open, setOpen, trigger, menu, pos, mounted } = usePopover(232);
  useFocusInside(menu, open, ".menu__item");
  const close = () => setOpen(false);

  return (
    <>
      <button ref={trigger} type="button" className="side-user side-user--btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="avatar">{initials(userName)}</span>
        <span className="side-user__text hide-collapsed">
          <b className="truncate">{userName}</b>
          <span className="truncate">{orgName}</span>
        </span>
        <IconSelector className="ti hide-collapsed side-user__chev" size={14} aria-hidden />
      </button>
      {mounted &&
        createPortal(
          <div ref={menu} className="menu profile-menu" role="menu" style={pos} data-open={open ? "" : undefined} inert={!open}>
            <div className="profile-menu__head">
              <b className="truncate">{userName}</b>
              <span className="truncate">{email}</span>
            </div>
            <div className="menu__sep" />
            <Link role="menuitem" className="menu__item" href="/app/settings" onClick={close}>
              <IconSettings className="ti" size={16} aria-hidden />
              Settings
            </Link>
            <Link role="menuitem" className="menu__item" href="/app/settings/team" onClick={close}>
              <IconUsers className="ti" size={16} aria-hidden />
              Team
            </Link>
            <button role="menuitem" type="button" className="menu__item" onClick={() => (close(), openSearch())}>
              <IconCommand className="ti" size={16} aria-hidden />
              Search
              <span className="kbd">Ctrl K</span>
            </button>
            <button role="menuitem" type="button" className="menu__item" onClick={toggleTheme}>
              <IconMoonFilled className="ti" size={16} aria-hidden />
              <span className="dark:hidden">Dark mode</span>
              <span className="hidden dark:inline">Light mode</span>
            </button>
            <div className="menu__sep" />
            <form action={signOut}>
              <button role="menuitem" type="submit" className="menu__item">
                <IconLogout className="ti" size={16} aria-hidden />
                Sign out
              </button>
            </form>
          </div>,
          document.body,
        )}
    </>
  );
}
