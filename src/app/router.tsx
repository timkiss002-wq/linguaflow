import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { FullPageSpinner } from '@/components/FullPageSpinner';
import { GuestOnly, RequireAuth } from '@/features/auth/guards';
import LandingPage from '@/pages/LandingPage';
import NotFoundPage from '@/pages/NotFoundPage';
import RouteErrorPage from '@/pages/RouteErrorPage';
import { AppLayout } from './layout/AppLayout';
import { DeLayout, KoLayout, ZhLayout } from './layout/ZhLayout';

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
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const IeltsTestsPage = lazy(() => import('@/pages/IeltsTestsPage'));
const IeltsTestPage = lazy(() => import('@/pages/IeltsTestPage'));
const Passage3Redirect = lazy(() => import('@/pages/Passage3Redirect'));
const Passage3PracticePage = lazy(() => import('@/pages/Passage3PracticePage'));
const Passage3ImportPage = lazy(() => import('@/pages/Passage3ImportPage'));
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage'));
const SceneTryPage = lazy(() => import('@/pages/SceneTryPage'));
const ListeningPage = lazy(() => import('@/pages/ListeningPage'));
const ListeningDayPage = lazy(() => import('@/pages/ListeningDayPage'));
const GrammarDayPage = lazy(() => import('@/pages/GrammarDayPage'));
const GrammarPage = lazy(() => import('@/pages/GrammarPage'));
const StructurePage = lazy(() => import('@/pages/StructurePage'));
const BookExercisePage = lazy(() => import('@/pages/BookExercisePage'));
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
const ExerciseSetPage = lazy(() => import('@/pages/ExerciseSetPage'));
const EnglishItPage = lazy(() => import('@/pages/EnglishItPage'));
const GapDayPage = lazy(() => import('@/pages/GapDayPage'));
const GapHubPage = lazy(() => import('@/pages/GapHubPage'));
const ZhHomePage = lazy(() => import('@/pages/zh/ZhHomePage'));
const ZhGrammarPage = lazy(() => import('@/pages/zh/ZhGrammarPage'));
const ZhArrangeDayPage = lazy(() => import('@/pages/zh/ZhArrangeDayPage'));
const ZhGapPage = lazy(() => import('@/pages/zh/ZhGapPage'));
const ZhGapDayPage = lazy(() => import('@/pages/zh/ZhGapDayPage'));
const ZhRoadPage = lazy(() => import('@/pages/zh/ZhRoadPage'));
const ZhTalksPage = lazy(() => import('@/pages/zh/ZhTalksPage'));
const ZhTalkPage = lazy(() => import('@/pages/zh/ZhTalkPage'));
const CscaSubjectPage = lazy(() => import('@/pages/csca/CscaSubjectPage'));
const CscaStagePage = lazy(() => import('@/pages/csca/CscaStagePage'));
const CscaTestPage = lazy(() => import('@/pages/csca/CscaTestPage'));
const CscaWordsPage = lazy(() => import('@/pages/csca/CscaWordsPage'));
const CscaReviewPage = lazy(() => import('@/pages/csca/CscaReviewPage'));
const HskkPage = lazy(() => import('@/pages/zh/HskkPage'));
const DeHomePage = lazy(() => import('@/pages/de/DeHomePage'));
const DeLessonPage = lazy(() => import('@/pages/de/DeLessonPage'));
const DeSoundsPage = lazy(() => import('@/pages/de/DeSoundsPage'));
const DeSoundLessonPage = lazy(() => import('@/pages/de/DeSoundLessonPage'));
const DeWordsPage = lazy(() => import('@/pages/de/DeWordsPage'));
const DeReviewPage = lazy(() => import('@/pages/de/DeReviewPage'));
const DeGrammarPage = lazy(() => import('@/pages/de/DeGrammarPage'));
const DeTalksPage = lazy(() => import('@/pages/de/DeTalksPage'));
const KoHomePage = lazy(() => import('@/pages/ko/KoHomePage'));
const KoStudyPage = lazy(() => import('@/pages/ko/KoStudyPage'));
const KoAlphabetPage = lazy(() => import('@/pages/ko/KoAlphabetPage'));
const KoCoursePage = lazy(() => import('@/pages/ko/KoCoursePage'));
const KoLessonPage = lazy(() => import('@/pages/ko/KoLessonPage'));
const KoWordsPage = lazy(() => import('@/pages/ko/KoWordsPage'));
const KoGrammarPage = lazy(() => import('@/pages/ko/KoGrammarPage'));
const KoScenePage = lazy(() => import('@/pages/ko/KoScenePage'));
const DeScenePage = lazy(() => import('@/pages/de/DeScenePage'));
const KoTalksPage = lazy(() => import('@/pages/ko/KoTalksPage'));
const KoTestsPage = lazy(() => import('@/pages/ko/KoTestsPage'));
const KoTestPage = lazy(() => import('@/pages/ko/KoTestPage'));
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
          { path: '/ko/tu-vung', element: page(<KoWordsPage />) },
          { path: '/ko/ngu-phap', element: page(<KoGrammarPage />) },
          { path: '/ko/hoi-thoai', element: page(<KoTalksPage />) },
          { path: '/ko/hoi-thoai/:sceneId', element: page(<KoScenePage />) },
          { path: '/ko/de-thi', element: page(<KoTestsPage />) },
          { path: '/ko/de-thi/:n', element: page(<KoTestPage />) },
          { path: '/ko/so-cap', element: page(<KoCoursePage />) },
          { path: '/ko/so-cap/on', element: page(<KoCourseReviewPage />) },
          { path: '/ko/so-cap/:lesson', element: page(<KoLessonPage />) },
        ],
      },
      // German site: sounds, then 30 lessons for the basics of A1 (words, grammar, conversations).
      {
        element: (
          <RequireAuth>
            <DeLayout />
          </RequireAuth>
        ),
        children: [
          { path: '/de', element: page(<DeHomePage />) },
          { path: '/de/bai/:n', element: page(<DeLessonPage />) },
          { path: '/de/phat-am', element: page(<DeSoundsPage />) },
          { path: '/de/phat-am/:n', element: page(<DeSoundLessonPage />) },
          { path: '/de/tu-vung', element: page(<DeWordsPage />) },
          { path: '/de/on-tap', element: page(<DeReviewPage />) },
          { path: '/de/ngu-phap', element: page(<DeGrammarPage />) },
          { path: '/de/hoi-thoai', element: page(<DeTalksPage />) },
          { path: '/de/hoi-thoai/:sceneId', element: page(<DeScenePage />) },
        ],
      },
      // Chinese site: its own menu and pages (HSK 3.0, up to HSK5), switched to with EN / 中文 in the rail.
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
          { path: '/zh/hoi-thoai', element: page(<ZhTalksPage />) },
          { path: '/zh/hoi-thoai/:sceneId', element: page(<ZhTalkPage />) },
          { path: '/zh/hskk', element: page(<HskkPage />) },
          { path: '/zh/hskk/lam/:promptId', element: page(<HskkRoomPage />) },
          // Luyện thi CSCA: its own stages, tests and words, apart from the HSK road and notebook
          { path: '/zh/csca', element: <Navigate to="/zh/csca/tieng-trung" replace /> },
          { path: '/zh/csca/tu-vung', element: page(<CscaWordsPage />) },
          { path: '/zh/csca/on-tu', element: page(<CscaReviewPage />) },
          { path: '/zh/csca/:subject', element: page(<CscaSubjectPage />) },
          { path: '/zh/csca/:subject/de-thi', element: page(<CscaTestPage />) },
          { path: '/zh/csca/:subject/:n', element: page(<CscaStagePage />) },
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
          { path: '/bai-tap', element: page(<ExerciseSetPage />) },
          { path: '/tieng-anh-cntt', element: page(<EnglishItPage />) },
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
          { path: '/grammar', element: page(<GrammarPage />) },
          { path: '/ngu-phap/:date', element: page(<GrammarDayPage />) },
          { path: '/luyen-nghe', element: page(<ListeningPage />) },
          { path: '/luyen-nghe/bai/:sessionId', element: page(<ListeningDayPage />) },
          { path: '/luyen-nghe/:date', element: page(<ListeningDayPage />) },
          { path: '/hoi-thoai/:sceneId', element: page(<SceneTryPage />) },
          // Taken out on 30/12/2026 because they were hardly used; the daily grammar lesson and Ôn Writing took their place.
          ...['/trac-nghiem', '/dich-hoi-thoai', '/dich-truyen', '/on-ngu-phap', '/on-tap-loi', '/on-tap-tuan', '/tu-noi', '/lap-luan', '/dat-cau-hoi', '/truyen'].map((p) => ({ path: `${p}/*`, element: <Navigate to="/grammar" replace /> })),
          { path: '/tfng/*', element: <Navigate to="/ielts/reading" replace /> },
          { path: '/writing/*', element: <Navigate to="/on-writing" replace /> },
          { path: '/insights', element: <Navigate to="/statistics" replace /> },
          // The old grammar exercises (theory and translation, error correction, S-V-O) were replaced on 02/01/2027 by the
          // structures of IELTS and the exercises of the coursebook.
          { path: '/grammar/sach/:exerciseId', element: page(<BookExercisePage />) },
          { path: '/grammar/:topicId', element: page(<StructurePage />) },
          ...['/sua-loi', '/cau-svo', '/grammar/:topicId/sua-loi'].map((p) => ({ path: `${p}/*`, element: <Navigate to="/grammar" replace /> })),
          { path: '/vocabulary', element: page(<VocabularyPage />) },
          { path: '/vocabulary/practice', element: page(<VocabularyPracticePage />) },
          { path: '/writing-notebook', element: page(<WritingNotebookPage />) },
          { path: '/writing-notebook/practice', element: page(<WritingNotebookPracticePage />) },
          { path: '/bai-doc/:date', element: page(<ShortReadingPage />) },
          { path: '/word-forms', element: page(<WordFormsPage />) },
          { path: '/word-form-on-lai', element: page(<WordFormReviewPage />) },
          { path: '/review', element: page(<ReviewPage />) },
          { path: '/statistics', element: page(<StatisticsPage />) },
          { path: '/admin', element: page(<AdminPage />) },
          { path: '/settings', element: page(<SettingsPage />) },
          { path: '/onboarding', element: page(<OnboardingPage />) },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
