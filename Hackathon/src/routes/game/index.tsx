import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Header } from "~/components/Header";
import { useLanguageStore } from "~/stores/languageStore";
import { useAuthStore } from "~/stores/authStore";
import { t } from "~/utils/translations";
import { useTRPC } from "~/trpc/react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Trophy, RotateCcw, Play, ArrowLeft, Crown, Medal, Award, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

export const Route = createFileRoute("/game/")({
  component: GamePage,
});

type GameMode = {
  id: number;
  nameRu: string;
  nameKk: string;
  descriptionRu: string;
  descriptionKk: string;
  code: string;
  emoji: string;
};

type QuizQuestion = {
  id: number;
  questionRu: string;
  questionKk: string;
  options: Array<{ textRu: string; textKk: string }>;
  correctAnswerIndex: number;
};

function GamePage() {
  const language = useLanguageStore((state) => state.language);
  const token = useAuthStore((state) => state.token);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated());
  const trpc = useTRPC();

  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const gameModesQuery = useQuery(trpc.listGameModes.queryOptions());
  
  const leaderboardQuery = useQuery(
    trpc.getLeaderboard.queryOptions(
      {
        gameModeCode: selectedMode?.code || "",
        limit: 10,
      },
      {
        enabled: !!selectedMode && showLeaderboard,
      }
    )
  );

  const generateQuestionsMutation = useMutation(
    trpc.generateQuizQuestions.mutationOptions()
  );

  const submitScoreMutation = useMutation(
    trpc.submitGameScore.mutationOptions()
  );

  const startGame = async () => {
    if (!selectedMode) return;

    try {
      toast.loading(
        language === "ru" ? "Генерирую вопросы..." : "Сұрақтар генерацияланады...",
        { id: "generating" }
      );

      const result = await generateQuestionsMutation.mutateAsync({
        gameModeCode: selectedMode.code,
        count: 10,
        difficulty: "medium",
      });

      setQuestions(result.questions as QuizQuestion[]);
      setGameStarted(true);
      setCurrentQuestionIndex(0);
      setScore(0);
      setSelectedAnswer(null);
      setShowFeedback(false);
      setGameOver(false);

      toast.success(
        language === "ru" ? "Вопросы готовы!" : "Сұрақтар дайын!",
        { id: "generating" }
      );
    } catch (error) {
      toast.error(
        language === "ru" ? "Ошибка генерации вопросов" : "Сұрақтарды генерациялау қатесі",
        { id: "generating" }
      );
    }
  };

  const handleAnswerSelect = (answerIndex: number) => {
    if (showFeedback) return;

    setSelectedAnswer(answerIndex);
    setShowFeedback(true);

    const currentQuestion = questions[currentQuestionIndex];
    const isCorrect = answerIndex === currentQuestion.correctAnswerIndex;

    if (isCorrect) {
      setScore((prev) => prev + 10);
    }

    setTimeout(() => {
      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex((prev) => prev + 1);
        setSelectedAnswer(null);
        setShowFeedback(false);
      } else {
        setGameOver(true);
        if (isAuthenticated && token && selectedMode) {
          submitScoreMutation.mutate({
            token,
            gameModeCode: selectedMode.code,
            score: isCorrect ? score + 10 : score,
            level: questions.length,
          });
        }
      }
    }, 2000);
  };

  const resetGame = () => {
    setSelectedMode(null);
    setShowLeaderboard(false);
    setGameStarted(false);
    setQuestions([]);
    setCurrentQuestionIndex(0);
    setScore(0);
    setSelectedAnswer(null);
    setShowFeedback(false);
    setGameOver(false);
  };

  // Mode Selection Screen
  if (!selectedMode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
        <Header />
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="mb-8 text-8xl">♻️</div>
            <h1 className="mb-4 text-4xl font-bold text-gray-900">
              {t("game.title", language)}
            </h1>
            <p className="text-xl text-gray-600">
              {t("game.selectMode", language)}
            </p>
          </div>

          {gameModesQuery.isLoading ? (
            <div className="flex justify-center">
              <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {gameModesQuery.data?.gameModes.map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => setSelectedMode(mode)}
                  className="group relative overflow-hidden rounded-2xl bg-white p-8 shadow-xl transition-all hover:scale-105 hover:shadow-2xl"
                >
                  <div className="text-center">
                    <div className="mb-4 text-6xl">{mode.emoji}</div>
                    <h3 className="mb-2 text-xl font-bold text-gray-900">
                      {language === "ru" ? mode.nameRu : mode.nameKk}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {language === "ru" ? mode.descriptionRu : mode.descriptionKk}
                    </p>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Leaderboard Screen
  if (showLeaderboard) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
        <Header />
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <button
            onClick={() => setShowLeaderboard(false)}
            className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-5 w-5" />
            {t("game.backToModes", language)}
          </button>

          <div className="rounded-2xl bg-white p-8 shadow-xl">
            <div className="mb-8 text-center">
              <div className="mb-4 text-6xl">{selectedMode.emoji}</div>
              <h2 className="text-3xl font-bold text-gray-900">
                {t("game.leaderboard", language)}
              </h2>
              <p className="mt-2 text-gray-600">
                {language === "ru" ? selectedMode.nameRu : selectedMode.nameKk}
              </p>
            </div>

            {leaderboardQuery.isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
              </div>
            ) : leaderboardQuery.data?.entries.length === 0 ? (
              <p className="py-12 text-center text-gray-600">
                {t("game.noScores", language)}
              </p>
            ) : (
              <div className="space-y-3">
                {leaderboardQuery.data?.entries.map((entry, index) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between rounded-lg p-4 ${
                      index === 0
                        ? "bg-gradient-to-r from-yellow-100 to-yellow-50"
                        : index === 1
                        ? "bg-gradient-to-r from-gray-100 to-gray-50"
                        : index === 2
                        ? "bg-gradient-to-r from-orange-100 to-orange-50"
                        : "bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white font-bold text-gray-900">
                        {index === 0 ? (
                          <Crown className="h-6 w-6 text-yellow-500" />
                        ) : index === 1 ? (
                          <Medal className="h-6 w-6 text-gray-400" />
                        ) : index === 2 ? (
                          <Award className="h-6 w-6 text-orange-500" />
                        ) : (
                          index + 1
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">
                          {entry.user.name || entry.user.email}
                        </p>
                        <p className="text-sm text-gray-600">
                          {t("game.level", language)} {entry.level}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-gray-900">{entry.score}</p>
                      <p className="text-xs text-gray-600">{t("game.score", language)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={() => {
                setShowLeaderboard(false);
                startGame();
              }}
              className="mt-8 w-full rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4 text-lg font-bold text-white shadow-lg transition-all hover:from-blue-700 hover:to-purple-700"
            >
              <Play className="mr-2 inline h-5 w-5" />
              {t("game.playMode", language)}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Game Start Screen
  if (!gameStarted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
        <Header />
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
          <div className="max-w-2xl text-center">
            <button
              onClick={resetGame}
              className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-5 w-5" />
              {t("game.backToModes", language)}
            </button>

            <div className="mb-8 text-8xl">{selectedMode.emoji}</div>
            <h1 className="mb-4 text-4xl font-bold text-gray-900">
              {language === "ru" ? selectedMode.nameRu : selectedMode.nameKk}
            </h1>
            <p className="mb-8 text-xl text-gray-600">
              {language === "ru" ? selectedMode.descriptionRu : selectedMode.descriptionKk}
            </p>

            <div className="flex gap-4 justify-center">
              <button
                onClick={startGame}
                disabled={generateQuestionsMutation.isPending}
                className="flex items-center gap-3 rounded-full bg-gradient-to-r from-green-600 to-blue-600 px-12 py-4 text-xl font-bold text-white shadow-2xl transition-all hover:scale-105 hover:shadow-3xl disabled:opacity-50"
              >
                {generateQuestionsMutation.isPending ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin" />
                    {language === "ru" ? "Подготовка..." : "Дайындық..."}
                  </>
                ) : (
                  <>
                    <Play className="h-6 w-6" />
                    {t("game.start", language)}
                  </>
                )}
              </button>

              <button
                onClick={() => setShowLeaderboard(true)}
                className="flex items-center gap-3 rounded-full bg-white px-12 py-4 text-xl font-bold text-gray-900 shadow-2xl transition-all hover:scale-105 hover:shadow-3xl"
              >
                <Trophy className="h-6 w-6 text-yellow-500" />
                {t("game.viewLeaderboard", language)}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Game Over Screen
  if (gameOver) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
        <Header />
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
          <div className="max-w-2xl text-center">
            <div className="mb-8 text-8xl">🏆</div>
            <h1 className="mb-4 text-4xl font-bold text-gray-900">
              {t("game.gameOver", language)}
            </h1>
            <div className="mb-8 rounded-2xl bg-white p-8 shadow-xl">
              <p className="mb-4 text-2xl font-bold text-gray-900">
                {t("game.finalScore", language)}: {score}
              </p>
              <p className="text-lg text-gray-600">
                {language === "ru"
                  ? `Вы ответили на ${questions.length} вопросов!`
                  : `Сіз ${questions.length} сұраққа жауап бердіңіз!`}
              </p>
            </div>

            <div className="flex gap-4 justify-center">
              <button
                onClick={startGame}
                disabled={generateQuestionsMutation.isPending}
                className="flex items-center gap-3 rounded-full bg-gradient-to-r from-green-600 to-blue-600 px-12 py-4 text-xl font-bold text-white shadow-2xl transition-all hover:scale-105 disabled:opacity-50"
              >
                <RotateCcw className="h-6 w-6" />
                {t("game.restart", language)}
              </button>

              <button
                onClick={() => {
                  setGameOver(false);
                  setGameStarted(false);
                  setShowLeaderboard(true);
                }}
                className="flex items-center gap-3 rounded-full bg-white px-12 py-4 text-xl font-bold text-gray-900 shadow-2xl transition-all hover:scale-105"
              >
                <Trophy className="h-6 w-6 text-yellow-500" />
                {t("game.viewLeaderboard", language)}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active Game Screen
  const currentQuestion = questions[currentQuestionIndex];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
      <Header />

      <div className="mx-auto max-w-4xl px-4 py-12">
        {/* Score and Progress */}
        <div className="mb-8 flex items-center justify-between rounded-2xl bg-white p-6 shadow-xl">
          <div className="flex items-center gap-4">
            <Trophy className="h-8 w-8 text-yellow-500" />
            <div>
              <p className="text-sm text-gray-600">{t("game.score", language)}</p>
              <p className="text-3xl font-bold text-gray-900">{score}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600">
              {language === "ru" ? "Вопрос" : "Сұрақ"}
            </p>
            <p className="text-3xl font-bold text-gray-900">
              {currentQuestionIndex + 1}/{questions.length}
            </p>
          </div>
        </div>

        {/* Question */}
        <div className="mb-8 rounded-2xl bg-white p-8 shadow-xl">
          <h2 className="mb-6 text-2xl font-bold text-gray-900">
            {language === "ru" ? currentQuestion.questionRu : currentQuestion.questionKk}
          </h2>

          <div className="space-y-4">
            {currentQuestion.options.map((option, index) => {
              const isSelected = selectedAnswer === index;
              const isCorrect = index === currentQuestion.correctAnswerIndex;
              const showResult = showFeedback;

              let buttonClass = "w-full rounded-xl border-2 p-4 text-left transition-all hover:scale-105";

              if (showResult) {
                if (isSelected && isCorrect) {
                  buttonClass += " bg-green-100 border-green-500";
                } else if (isSelected && !isCorrect) {
                  buttonClass += " bg-red-100 border-red-500";
                } else if (isCorrect) {
                  buttonClass += " bg-green-50 border-green-300";
                } else {
                  buttonClass += " border-gray-300 opacity-50";
                }
              } else {
                buttonClass += " border-gray-300 hover:border-blue-500 hover:bg-blue-50";
              }

              return (
                <button
                  key={index}
                  onClick={() => handleAnswerSelect(index)}
                  disabled={showFeedback}
                  className={buttonClass}
                >
                  <span className="text-lg font-medium text-gray-900">
                    {language === "ru" ? option.textRu : option.textKk}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback */}
        {showFeedback && (
          <div
            className={`rounded-2xl p-6 text-center text-2xl font-bold shadow-xl ${
              selectedAnswer === currentQuestion.correctAnswerIndex
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {selectedAnswer === currentQuestion.correctAnswerIndex
              ? t("game.correct", language)
              : t("game.incorrect", language)}
          </div>
        )}
      </div>
    </div>
  );
}
