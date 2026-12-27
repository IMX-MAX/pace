import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { todayString } from "@/lib/dates";
import { loadComments, loadTaggable } from "../comments";
import { orgTag } from "../revalidate";
import * as clientDetail from "./client-detail";
import * as clients from "./clients";
import * as messages from "./messages";
import * as org from "./org";
import * as project from "./project";
import * as team from "./team";
import * as time from "./time";

/*
 * What pages read, kept until something in the company is saved. Every change goes through memberForAction or the
 * client link's own check, and both call bumpOrg, so a page never shows something older than the last save.
 * Actions must keep reading straight from the database: they decide things, and those answers have to be exact.
 */

const keep = (orgId: string) => {
  cacheTag(orgTag(orgId));
  cacheLife({ stale: 300, revalidate: 86_400, expire: 7 * 86_400 });
};

async function jobs(orgId: string, today: string) {
  "use cache: remote";
  keep(orgId);
  return org.loadOrg(orgId, today);
}
/** `loggedToday` depends on the date, so the date is part of the key. */
export const loadOrg = cache((orgId: string) => jobs(orgId, todayString()));

export async function loadArchived(orgId: string) {
  "use cache: remote";
  keep(orgId);
  return org.loadArchived(orgId);
}

export async function loadNotifications(orgId: string, memberId: string) {
  "use cache: remote";
  keep(orgId);
  return messages.loadNotifications(orgId, memberId);
}

export async function loadOnTheClock(orgId: string) {
  "use cache: remote";
  keep(orgId);
  return time.loadOnTheClock(orgId);
}

/** A job's pages, loaded only if the job is this company's. Null means it isn't. */
export async function loadSharedRecord(orgId: string, projectId: string) {
  "use cache: remote";
  keep(orgId);
  return (await project.projectInOrg(orgId, projectId)) ? project.loadSharedRecord(projectId) : null;
}

/** Contractor-only. Never call this from the client link. */
export async function loadJobRoom(orgId: string, projectId: string) {
  "use cache: remote";
  keep(orgId);
  if (!(await project.projectInOrg(orgId, projectId))) return null;
  const [priv, thread, logs, files, hours, comments] = await Promise.all([
    project.loadPrivateRecord(projectId),
    messages.loadThread(projectId),
    project.loadLogs(projectId, { sharedOnly: false }),
    project.loadFiles(projectId, { sharedOnly: false }),
    time.loadJobHours(projectId),
    loadComments(projectId),
  ]);
  return { priv, thread, logs, files, hours, comments };
}

export async function loadPeople(orgId: string) {
  "use cache: remote";
  keep(orgId);
  const [members, taggable, savedSchedules] = await Promise.all([team.loadTeam(orgId), loadTaggable(orgId), project.loadSchedules(orgId)]);
  return { team: members, taggable, savedSchedules };
}

export async function loadClients(orgId: string) {
  "use cache: remote";
  keep(orgId);
  return clients.loadClients(orgId);
}

async function client(orgId: string, clientId: string, today: string) {
  "use cache: remote";
  keep(orgId);
  return clientDetail.loadClientDetail(orgId, clientId, today);
}
export const loadClientDetail = (orgId: string, clientId: string) => client(orgId, clientId, todayString());

export async function loadHours(orgId: string, week: string, memberId: string, everyone: boolean) {
  "use cache: remote";
  keep(orgId);
  const [rows, open, lastJob] = await Promise.all([time.loadWeek(orgId, week, everyone ? undefined : memberId), time.loadClockJobs(orgId), time.loadLastJob(memberId)]);
  return { rows, jobs: open, lastJob };
}

/** What the client link shows. `loadPortal` has already checked the link. */
export async function loadPortalParts(orgId: string, projectId: string) {
  "use cache: remote";
  keep(orgId);
  const [record, thread, logs, files] = await Promise.all([
    project.loadSharedRecord(projectId),
    messages.loadThread(projectId),
    project.loadLogs(projectId, { sharedOnly: true }),
    project.loadFiles(projectId, { sharedOnly: true }),
  ]);
  return { record, thread, logs, files };
}
