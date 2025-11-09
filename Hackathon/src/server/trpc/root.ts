import {
  createCallerFactory,
  createTRPCRouter,
  baseProcedure,
} from "~/server/trpc/main";
import { createComplaint } from "~/server/trpc/procedures/createComplaint";
import { listComplaints } from "~/server/trpc/procedures/listComplaints";
import { getComplaint } from "~/server/trpc/procedures/getComplaint";
import { updateComplaintStatus } from "~/server/trpc/procedures/updateComplaintStatus";
import { listNotifications } from "~/server/trpc/procedures/listNotifications";
import { createNotification } from "~/server/trpc/procedures/createNotification";
import { getMinioBaseUrl } from "~/server/trpc/procedures/getMinioBaseUrl";
import { generatePhotoUploadUrl } from "~/server/trpc/procedures/generatePhotoUploadUrl";
import { registerUser } from "~/server/trpc/procedures/registerUser";
import { loginUser } from "~/server/trpc/procedures/loginUser";
import { getMe } from "~/server/trpc/procedures/getMe";
import { updateProfile } from "~/server/trpc/procedures/updateProfile";
import { listEvents } from "~/server/trpc/procedures/listEvents";
import { createEvent } from "~/server/trpc/procedures/createEvent";
import { voteOnComplaint } from "~/server/trpc/procedures/voteOnComplaint";
import { getComplaintWithUserVote } from "~/server/trpc/procedures/getComplaintWithUserVote";
import { getComplaintAssistance } from "~/server/trpc/procedures/getComplaintAssistance";
import { generateQuizQuestions } from "~/server/trpc/procedures/generateQuizQuestions";
import { getQuizQuestions } from "~/server/trpc/procedures/getQuizQuestions";
import { submitGameScore } from "~/server/trpc/procedures/submitGameScore";
import { getLeaderboard } from "~/server/trpc/procedures/getLeaderboard";
import { listGameModes } from "~/server/trpc/procedures/listGameModes";
import { getUserStats } from "~/server/trpc/procedures/getUserStats";
import { listAchievements } from "~/server/trpc/procedures/listAchievements";
import { getLeaderboardByPoints } from "~/server/trpc/procedures/getLeaderboardByPoints";
import { listEducationalArticles } from "~/server/trpc/procedures/listEducationalArticles";
import { getArticle } from "~/server/trpc/procedures/getArticle";
import { listSustainabilityTips } from "~/server/trpc/procedures/listSustainabilityTips";
import { getAnalyticsDashboard } from "~/server/trpc/procedures/getAnalyticsDashboard";
import { scrapeAndCreateNotifications } from "~/server/trpc/procedures/scrapeAndCreateNotifications";

export const appRouter = createTRPCRouter({
  // Complaint procedures
  createComplaint,
  listComplaints,
  getComplaint,
  getComplaintWithUserVote,
  updateComplaintStatus,
  voteOnComplaint,
  getComplaintAssistance,
  
  // Notification procedures
  listNotifications,
  createNotification,
  scrapeAndCreateNotifications,
  
  // MinIO procedures
  getMinioBaseUrl,
  generatePhotoUploadUrl,
  
  // Auth procedures
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  
  // Event procedures
  listEvents,
  createEvent,
  
  // Game procedures
  listGameModes,
  generateQuizQuestions,
  getQuizQuestions,
  submitGameScore,
  getLeaderboard,
  
  // Rewards procedures
  getUserStats,
  listAchievements,
  getLeaderboardByPoints,
  
  // Educational content procedures
  listEducationalArticles,
  getArticle,
  listSustainabilityTips,
  
  // Analytics procedures
  getAnalyticsDashboard,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
