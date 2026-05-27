import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Run every minute to process scheduled messages
crons.interval(
  "process scheduled messages",
  { minutes: 1 },
  internal.scheduledMessages.processScheduledMessages
);

// Run every minute to process scheduled posts
crons.interval(
  "process scheduled posts",
  { minutes: 1 },
  internal.scheduledPosts.processScheduledPosts
);

export default crons;
