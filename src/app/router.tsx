import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { FullPageSpinner } from '@/components/FullPageSpinner';
import { GuestOnly, RequireAuth } from '@/features/auth/guards';
import LandingPage from '@/pages/LandingPage';
import NotFoundPage from '@/pages/NotFoundPage';
import RouteErrorPage from '@/pages/RouteErrorPage';
import { AppLayout } from './layout/AppLayout';
import { KoLayout, ZhLayout } from './layout/ZhLayout';

const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const VocabularyPage = lazy(() => import('@/pages/VocabularyPage'));
const VocabularyPracticePage = lazy(() => import('@/pages/VocabularyPracticePage'));
const WordFormReviewPage = lazy(() => import('@/pages/WordFormReviewPage'));
const WritingNotebookPage = lazy(() => import('@/pages/WritingNotebookPage'));
const WritingNotebookPracticePage = lazy(() => import('@/pages/WritingNotebookPracticePage'));
const WordFormsPage = lazy(() => import('@/pages/WordFormsPage'));
const ShortReadingPage = lazy(() => import('@/pages/ShortReadingPage'));
const ReviewPage = lazy(() => import('@/pages/ReviewPage'));
const StatisticsPage = lazy(() => import('@/pages/StatisticsPage'));
const InsightsPage = lazy(() => import('@/pages/InsightsPage'));
const WritingPage = lazy(() => import('@/pages/WritingPage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const WritingEditorPage = lazy(() => import('@/pages/WritingEditorPage'));
const WritingResultPage = lazy(() => import('@/pages/WritingResultPage'));
const GuidedWritingPage = lazy(() => import('@/pages/GuidedWritingPage'));
const GuidedPracticePage = lazy(() => import('@/pages/GuidedPracticePage'));
const IeltsTestsPage = lazy(() => import('@/pages/IeltsTestsPage'));
const IeltsTestPage = lazy(() => import('@/pages/IeltsTestPage'));
const Passage3Redirect = lazy(() => import('@/pages/Passage3Redirect'));
const Passage3PracticePage = lazy(() => import('@/pages/Passage3PracticePage'));
const Passage3ImportPage = lazy(() => import('@/pages/Passage3ImportPage'));
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage'));
const GrammarPage = lazy(() => import('@/pages/GrammarPage'));
const GrammarDrillPage = lazy(() => import('@/pages/GrammarDrillPage'));
const WritingReviewPage = lazy(() => import('@/pages/WritingReviewPage'));
const WritingReviewTaskPage = lazy(() => import('@/pages/WritingReviewTaskPage'));
const RoadmapPage = lazy(() => import('@/pages/RoadmapPage'));
const RoadmapDayPage = lazy(() => import('@/pages/RoadmapDayPage'));
const ChapterPage = lazy(() => import('@/pages/ChapterPage'));
const PlacementPage = lazy(() => import('@/pages/PlacementPage'));
const SentencesPage = lazy(() => import('@/pages/SentencesPage'));
const ExampleTranslatePage = lazy(() => import('@/pages/ExampleTranslatePage'));
const WordFormWeekPage = lazy(() => import('@/pages/WordFormWeekPage'));
const WritingWeekPage = lazy(() => import('@/pages/WritingWeekPage'));
const GrammarFixPage = lazy(() => import('@/pages/GrammarFixPage'));
const SvoPage = lazy(() => import('@/pages/SvoPage'));
const ComicsPage = lazy(() => import('@/pages/ComicsPage'));
const ExerciseSetPage = lazy(() => import('@/pages/ExerciseSetPage'));
const EnglishItPage = lazy(() => import('@/pages/EnglishItPage'));
const DailyMcqPage = lazy(() => import('@/pages/DailyMcqPage'));
const TranslateDialoguePage = lazy(() => import('@/pages/TranslateDialoguePage'));
const GapDayPage = lazy(() => import('@/pages/GapDayPage'));
const GapHubPage = lazy(() => import('@/pages/GapHubPage'));
const WeekMistakesPage = lazy(() => import('@/pages/WeekMistakesPage'));
const TranslateStoryPage = lazy(() => import('@/pages/TranslateStoryPage'));
const GrammarReviewPage = lazy(() => import('@/pages/GrammarReviewPage'));
const LinkingPage = lazy(() => import('@/pages/LinkingPage'));
const ArguePage = lazy(() => import('@/pages/ArguePage'));
const QuestionsPage = lazy(() => import('@/pages/QuestionsPage'));
const TfngPage = lazy(() => import('@/pages/TfngPage'));
const ComicChapterPage = lazy(() => import('@/pages/ComicChapterPage'));
const ZhHomePage = lazy(() => import('@/pages/zh/ZhHomePage'));
const ZhGrammarPage = lazy(() => import('@/pages/zh/ZhGrammarPage'));
const ZhArrangeDayPage = lazy(() => import('@/pages/zh/ZhArrangeDayPage'));
const ZhGapPage = lazy(() => import('@/pages/zh/ZhGapPage'));
const ZhGapDayPage = lazy(() => import('@/pages/zh/ZhGapDayPage'));
const ZhRoadPage = lazy(() => import('@/pages/zh/ZhRoadPage'));
const HskkPage = lazy(() => import('@/pages/zh/HskkPage'));
const KoHomePage = lazy(() => import('@/pages/ko/KoHomePage'));
const KoStudyPage = lazy(() => import('@/pages/ko/KoStudyPage'));
const KoAlphabetPage = lazy(() => import('@/pages/ko/KoAlphabetPage'));
const KoCoursePage = lazy(() => import('@/pages/ko/KoCoursePage'));
const KoLessonPage = lazy(() => import('@/pages/ko/KoLessonPage'));
const KoCourseReviewPage = lazy(() => import('@/pages/ko/KoCourseReviewPage'));
const HskkRoomPage = lazy(() => import('@/pages/zh/HskkRoomPage'));

const page = (el: ReactNode) => <Suspense fallback={<FullPageSpinner />}>{el}</Suspense>;

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    element: <Outlet />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/login', element: <GuestOnly>{page(<LoginPage />)}</GuestOnly> },
      { path: '/register', element: <GuestOnly>{page(<RegisterPage />)}</GuestOnly> },
      { path: '/forgot-password', element: <GuestOnly>{page(<ForgotPasswordPage />)}</GuestOnly> },
      // Not GuestOnly: the email link signs the user in, then they set a new password here.
      { path: '/reset-password', element: page(<ResetPasswordPage />) },
      // Korean site: Hangul from zero (lessons + review) and the alphabet reference.
      {
        element: (
          <RequireAuth>
            <KoLayout />
          </RequireAuth>
        ),
        children: [
          { path: '/ko', element: page(<KoHomePage />) },
          { path: '/ko/bang-chu-cai', element: page(<KoAlphabetPage />) },
          { path: '/ko/hoc/:kind', element: page(<KoStudyPage />) },
          { path: '/ko/so-cap', element: page(<KoCoursePage />) },
          { path: '/ko/so-cap/on', element: page(<KoCourseReviewPage />) },
          { path: '/ko/so-cap/:lesson', element: page(<KoLessonPage />) },
        ],
      },
      // Chinese site: its own menu and pages (HSK4–6 characters), switched to with EN / 中文 in the rail.
      {
        element: (
          <RequireAuth>
            <ZhLayout />
          </RequireAuth>
        ),
        children: [
          { path: '/zh', element: page(<ZhHomePage />) },
          // the notebook and its review are the English pages, with the words of this site
          { path: '/zh/tu-vung', element: page(<VocabularyPage />) },
          { path: '/zh/tu-vung/luyen', element: page(<VocabularyPracticePage />) },
          { path: '/zh/on-tap', element: page(<ReviewPage />) },
          { path: '/zh/duc-lo', element: page(<ZhGapPage />) },
          { path: '/zh/duc-lo/hom-nay', element: page(<ZhGapDayPage />) },
          { path: '/zh/hoc/*', element: <Navigate to="/zh/on-tap" replace /> },
          { path: '/zh/lo-trinh', element: page(<ZhRoadPage />) },
          { path: '/zh/ngu-phap', element: page(<ZhGrammarPage />) },
          { path: '/zh/ngu-phap/hom-nay', element: page(<ZhArrangeDayPage />) },
          { path: '/zh/hskk', element: page(<HskkPage />) },
          { path: '/zh/hskk/lam/:promptId', element: page(<HskkRoomPage />) },
        ],
      },
      {
        element: (
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        ),
        children: [
          { path: '/dashboard', element: page(<DashboardPage />) },
          // Writing review in the teacher's template; it began as the sprint for the centre test of 19/12/2026.
          { path: '/on-writing', element: page(<WritingReviewPage />) },
          { path: '/on-writing/:taskId', element: page(<WritingReviewTaskPage />) },
          { path: '/thi-19-12/*', element: <Navigate to="/on-writing" replace /> },
          { path: '/lo-trinh', element: page(<RoadmapPage />) },
          { path: '/lo-trinh/kiem-tra', element: page(<PlacementPage />) },
          { path: '/lo-trinh/:date', element: page(<RoadmapDayPage />) },
          { path: '/chang/:chapterId', element: page(<ChapterPage />) },
          { path: '/viet-cau/:date', element: page(<SentencesPage />) },
          { path: '/dich-vi-du/:date', element: page(<ExampleTranslatePage />) },
          { path: '/word-form/:date', element: page(<WordFormWeekPage />) },
          { path: '/writing-tuan/:date', element: page(<WritingWeekPage />) },
          { path: '/sua-loi/:date', element: page(<GrammarFixPage />) },
          { path: '/cau-svo', element: page(<SvoPage />) },
          { path: '/cau-svo/:date', element: page(<SvoPage />) },
          // Listening, dictation lessons and the adaptive level test were removed with the IELTS path (Reading + Writing only).
          { path: '/lessons/*', element: <Navigate to="/dashboard" replace /> },
          { path: '/my-learning', element: <Navigate to="/dashboard" replace /> },
          { path: '/level-test/*', element: <Navigate to="/lo-trinh/kiem-tra" replace /> },
          { path: '/ielts/listening', element: <Navigate to="/ielts/reading" replace /> },
          { path: '/ielts', element: <Navigate to="/ielts/reading" replace /> },
          { path: '/ielts/reading', element: page(<IeltsTestsPage skill="reading" />) },
          { path: '/ielts/passage3', element: page(<Passage3Redirect />) },
          { path: '/ielts/passage3/edit/:key', element: page(<Passage3ImportPage />) },
          { path: '/ielts/passage3/:setId', element: page(<Passage3PracticePage />) },
          { path: '/ielts/:testId', element: page(<IeltsTestPage />) },
          { path: '/truyen', element: page(<ComicsPage />) },
          { path: '/bai-tap', element: page(<ExerciseSetPage />) },
          { path: '/tieng-anh-cntt', element: page(<EnglishItPage />) },
          { path: '/trac-nghiem/:date', element: page(<DailyMcqPage />) },
          { path: '/tfng/:date', element: page(<TfngPage />) },
          { path: '/dich-hoi-thoai/:date', element: page(<TranslateDialoguePage />) },
          // Writing & Speaking: the daily gap-fill sentences (07/12/2026) replaced the essay translation, the Speaking
          // topics, the phrase list and the exam sprint pages; their old links lead to the new practice.
          { path: '/cau-ngu-phap', element: page(<GapHubPage />) },
          { path: '/cau-duc-lo/:date', element: page(<GapDayPage />) },
          { path: '/luyen-viet/*', element: <Navigate to="/cau-ngu-phap" replace /> },
          { path: '/viet-bai/*', element: <Navigate to="/cau-ngu-phap" replace /> },
          { path: '/speaking/*', element: <Navigate to="/cau-ngu-phap" replace /> },
          { path: '/speaking-hom-nay/*', element: <Navigate to="/cau-ngu-phap" replace /> },
          { path: '/on-thi/*', element: <Navigate to="/cau-ngu-phap" replace /> },
          { path: '/cum-tu/*', element: <Navigate to="/cau-ngu-phap" replace /> },
          { path: '/dich-tra-loi/*', element: <Navigate to="/cau-ngu-phap" replace /> },
          { path: '/noi-lai/*', element: <Navigate to="/cau-ngu-phap" replace /> },
          { path: '/on-tap-tuan/:date', element: page(<WeekMistakesPage />) },
          { path: '/dich-truyen/:date', element: page(<TranslateStoryPage />) },
          { path: '/on-ngu-phap/:tag', element: page(<GrammarReviewPage />) },
          { path: '/on-tap-loi/:date', element: page(<GrammarReviewPage />) },
          { path: '/tu-noi/:date', element: page(<LinkingPage />) },
          { path: '/lap-luan/:date', element: page(<ArguePage />) },
          { path: '/dat-cau-hoi/:date', element: page(<QuestionsPage />) },
          { path: '/truyen/:bookId/:chapterId', element: page(<ComicChapterPage />) },
          { path: '/grammar', element: page(<GrammarPage />) },
          { path: '/grammar/:topicId', element: page(<GrammarDrillPage />) },
          { path: '/grammar/:topicId/sua-loi', element: page(<GrammarFixPage />) },
          { path: '/vocabulary', element: page(<VocabularyPage />) },
          { path: '/vocabulary/practice', element: page(<VocabularyPracticePage />) },
          { path: '/writing-notebook', element: page(<WritingNotebookPage />) },
          { path: '/writing-notebook/practice', element: page(<WritingNotebookPracticePage />) },
          { path: '/bai-doc/:date', element: page(<ShortReadingPage />) },
          { path: '/word-forms', element: page(<WordFormsPage />) },
          { path: '/word-form-on-lai', element: page(<WordFormReviewPage />) },
          { path: '/review', element: page(<ReviewPage />) },
          { path: '/statistics', element: page(<StatisticsPage />) },
          { path: '/writing', element: page(<WritingPage />) },
          { path: '/writing/new/:taskId', element: page(<WritingEditorPage />) },
          { path: '/writing/guided', element: page(<GuidedWritingPage />) },
          { path: '/writing/mistakes', element: <Navigate to="/writing" replace /> },
          { path: '/writing/guided/frame/:typeId', element: page(<GuidedPracticePage />) },
          { path: '/writing/guided/:promptId', element: page(<GuidedPracticePage />) },
          { path: '/writing/:submissionId', element: page(<WritingResultPage />) },
          { path: '/insights', element: page(<InsightsPage />) },
          { path: '/admin', element: page(<AdminPage />) },
          { path: '/settings', element: page(<SettingsPage />) },
          { path: '/onboarding', element: page(<OnboardingPage />) },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
