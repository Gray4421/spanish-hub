import React, { useMemo, useState, useEffect } from 'react';
import { geoNaturalEarth1, geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import worldAtlas from 'world-atlas/countries-110m.json';
import {
  MapPin,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Compass,
  Eye,
  Target,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MapQuizData, resolveAtlasCountryName } from '../data/scaHubData';

interface GeoFeature {
  type: 'Feature';
  id?: string | number;
  properties: { name: string };
  geometry: any;
}

interface InteractiveMapQuizProps {
  quiz: MapQuizData;
  onGenerateCustomMap?: (regionPrompt: string) => Promise<void>;
  isGeneratingMap?: boolean;
}

const REGION_BOUNDS: Record<string, { center: [number, number]; scale: number }> = {
  world: { center: [10, 15], scale: 155 },
  europe: { center: [14, 52], scale: 620 },
  'middle-east': { center: [42, 27], scale: 640 },
  africa: { center: [18, 2], scale: 360 },
  asia: { center: [95, 30], scale: 330 },
  'south-america': { center: [-60, -20], scale: 390 },
  'north-america': { center: [-96, 38], scale: 310 },
};

export default function InteractiveMapQuiz({
  quiz,
  onGenerateCustomMap,
  isGeneratingMap,
}: InteractiveMapQuizProps) {
  const [mode, setMode] = useState<'click-map' | 'identify' | 'atlas'>('click-map');
  const [zoomFactor, setZoomFactor] = useState<number>(1);
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [selectedAtlasCountry, setSelectedAtlasCountry] = useState<string | null>(null);

  // Quiz round state
  const [roundQueue, setRoundQueue] = useState<Array<{ atlasName: string; displayLabel: string; clue: string }>>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [score, setScore] = useState<{ correct: number; total: number }>({ correct: 0, total: 0 });
  const [answeredState, setAnsweredState] = useState<{
    isCorrect: boolean;
    clickedName: string;
    expectedName: string;
  } | null>(null);
  const [completedCountries, setCompletedCountries] = useState<Record<string, 'correct' | 'missed'>>({});
  const [roundDone, setRoundDone] = useState<boolean>(false);
  const [customRegionInput, setCustomRegionInput] = useState<string>('');

  const { features, validNames } = useMemo(() => {
    const topo: any = worldAtlas;
    const fc: any = feature(topo, topo.objects.countries);
    const list: GeoFeature[] = (fc.features || []).filter(
      (f: GeoFeature) => f.properties?.name && f.properties.name !== 'Antarctica'
    );
    const names = new Set<string>(list.map((f) => f.properties.name));
    return { features: list, validNames: names };
  }, []);

  const resolvedTargets = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ atlasName: string; displayLabel: string; clue: string }> = [];
    for (const t of quiz.targets) {
      const matched = resolveAtlasCountryName(t.country, validNames);
      if (matched && !seen.has(matched)) {
        seen.add(matched);
        list.push({
          atlasName: matched,
          displayLabel: t.country,
          clue: t.capitalOrClue || '',
        });
      }
    }
    return list;
  }, [quiz, validNames]);

  const targetNameSet = useMemo(
    () => new Set(resolvedTargets.map((t) => t.atlasName)),
    [resolvedTargets]
  );

  const startRound = () => {
    const shuffled = [...resolvedTargets].sort(() => Math.random() - 0.5);
    setRoundQueue(shuffled);
    setCurrentIdx(0);
    setScore({ correct: 0, total: 0 });
    setAnsweredState(null);
    setCompletedCountries({});
    setRoundDone(false);
  };

  useEffect(() => {
    startRound();
    setZoomFactor(1);
    setSelectedAtlasCountry(null);
  }, [quiz.id, quiz.title, resolvedTargets.length]);

  const width = 880;
  const height = 500;

  const { pathGenerator } = useMemo(() => {
    const regionKey = (quiz.region || 'world').toLowerCase();
    const targetFeatures = features.filter((f) => targetNameSet.has(f.properties.name));
    const isCustomQuiz = Boolean(quiz.id?.startsWith('custom-') || quiz.id === 'classroom-detected-map');

    if (isCustomQuiz && targetFeatures.length >= 2) {
      const proj = geoNaturalEarth1().fitExtent(
        [
          [75, 55],
          [width - 75, height - 55],
        ],
        { type: 'FeatureCollection', features: targetFeatures } as any
      );
      if (zoomFactor !== 1) {
        proj.scale(proj.scale() * zoomFactor);
      }
      return { pathGenerator: geoPath().projection(proj) };
    }

    if (regionKey === 'world' && targetFeatures.length === 0) {
      const proj = geoNaturalEarth1().fitExtent(
        [
          [20, 20],
          [width - 20, height - 20],
        ],
        { type: 'FeatureCollection', features } as any
      );
      if (zoomFactor !== 1) {
        proj.scale(proj.scale() * zoomFactor);
      }
      return { pathGenerator: geoPath().projection(proj) };
    }

    const preset = REGION_BOUNDS[regionKey];
    if (preset && regionKey !== 'world') {
      const proj = geoMercator()
        .center(preset.center)
        .scale(preset.scale * zoomFactor)
        .translate([width / 2, height / 2]);
      return { pathGenerator: geoPath().projection(proj) };
    }

    if (targetFeatures.length >= 2) {
      const proj = geoNaturalEarth1().fitExtent(
        [
          [75, 55],
          [width - 75, height - 55],
        ],
        { type: 'FeatureCollection', features: targetFeatures } as any
      );
      if (zoomFactor !== 1) {
        proj.scale(proj.scale() * zoomFactor);
      }
      return { pathGenerator: geoPath().projection(proj) };
    }

    const proj = geoNaturalEarth1()
      .scale(160 * zoomFactor)
      .translate([width / 2, height / 2 + 20]);
    return { pathGenerator: geoPath().projection(proj) };
  }, [features, targetNameSet, quiz.id, quiz.region, zoomFactor]);

  const currentTarget = roundQueue[currentIdx];

  const multipleChoiceOptions = useMemo(() => {
    if (!currentTarget || mode !== 'identify') return [];
    const others = resolvedTargets
      .filter((t) => t.atlasName !== currentTarget.atlasName)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    return [currentTarget, ...others].sort(() => Math.random() - 0.5);
  }, [currentTarget, resolvedTargets, mode]);

  const handleCountryClick = (countryName: string) => {
    if (mode === 'atlas') {
      setSelectedAtlasCountry(countryName);
      return;
    }

    if (mode !== 'click-map' || !currentTarget || answeredState !== null || roundDone) {
      return;
    }

    const isCorrect = countryName === currentTarget.atlasName;
    setAnsweredState({
      isCorrect,
      clickedName: countryName,
      expectedName: currentTarget.atlasName,
    });
    setScore((s) => ({
      correct: s.correct + (isCorrect ? 1 : 0),
      total: s.total + 1,
    }));
    setCompletedCountries((prev) => ({
      ...prev,
      [currentTarget.atlasName]: isCorrect ? 'correct' : 'missed',
    }));
  };

  const handleIdentifyOption = (chosenAtlasName: string) => {
    if (!currentTarget || answeredState !== null || roundDone) return;
    const isCorrect = chosenAtlasName === currentTarget.atlasName;
    setAnsweredState({
      isCorrect,
      clickedName: chosenAtlasName,
      expectedName: currentTarget.atlasName,
    });
    setScore((s) => ({
      correct: s.correct + (isCorrect ? 1 : 0),
      total: s.total + 1,
    }));
    setCompletedCountries((prev) => ({
      ...prev,
      [currentTarget.atlasName]: isCorrect ? 'correct' : 'missed',
    }));
  };

  const handleNextTarget = () => {
    if (currentIdx + 1 >= roundQueue.length) {
      setRoundDone(true);
      setAnsweredState(null);
    } else {
      setCurrentIdx((i) => i + 1);
      setAnsweredState(null);
    }
  };

  const selectedAtlasInfo = useMemo(() => {
    if (!selectedAtlasCountry) return null;
    const targetInfo = resolvedTargets.find((t) => t.atlasName === selectedAtlasCountry);
    return {
      name: selectedAtlasCountry,
      clue: targetInfo?.clue || 'Click a highlighted target country to review its clue for this quiz.',
      isTarget: !!targetInfo,
    };
  }, [selectedAtlasCountry, resolvedTargets]);

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl bg-slate-900 border border-slate-800 p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-amber-400 font-medium mb-1">
            <span>{quiz.sourceLabel || 'Interactive Map Quiz'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{resolvedTargets.length} Target Countries</span>
          </div>
          <h3 className="text-xl font-bold text-white font-display">{quiz.title}</h3>
          <p className="text-xs text-slate-400 mt-1">{quiz.instructions}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => { setMode('click-map'); startRound(); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap flex items-center gap-1.5 ${
                mode === 'click-map' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Target className="w-3.5 h-3.5" /> Click on Map
            </button>
            <button
              type="button"
              onClick={() => { setMode('identify'); startRound(); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap flex items-center gap-1.5 ${
                mode === 'identify' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" /> Identify Highlighted
            </button>
            <button
              type="button"
              onClick={() => setMode('atlas')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap flex items-center gap-1.5 ${
                mode === 'atlas' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Study Atlas
            </button>
          </div>
        </div>
      </div>

      {/* Main Map Stage + Prompt Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive SVG Map Canvas */}
        <div className="lg:col-span-8 rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-950/60">
            <div className="text-xs text-slate-400">
              {mode === 'atlas'
                ? hoveredCountry
                  ? `Hovering: ${hoveredCountry}`
                  : 'Click any country to inspect it'
                : mode === 'click-map'
                ? 'Click the country on the map matching the prompt'
                : 'Identify the country highlighted in gold'}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomFactor((z) => Math.min(2.6, Number((z + 0.3).toFixed(2))))}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomFactor((z) => Math.max(0.7, Number((z - 0.3).toFixed(2))))}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomFactor(1)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-200 transition"
              >
                Reset View
              </button>
            </div>
          </div>

          <div className="relative flex-1 bg-slate-950 min-h-[340px] flex items-center justify-center overflow-hidden">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto max-h-[500px] select-none"
              role="img"
              aria-label={`Interactive map for ${quiz.title}`}
            >
              <rect width={width} height={height} fill="#0b1220" />
              <g>
                {features.map((feat, idx) => {
                  const name = feat.properties.name;
                  const d = pathGenerator(feat as any) || '';
                  if (!d) return null;

                  const isTarget = targetNameSet.has(name);
                  const isHighlightedTarget =
                    mode === 'identify' && currentTarget?.atlasName === name && !roundDone;
                  const isAnsweredExpected =
                    answeredState && answeredState.expectedName === name;
                  const isAnsweredWrongClick =
                    answeredState && !answeredState.isCorrect && answeredState.clickedName === name;
                  const status = completedCountries[name];
                  const isHovered = hoveredCountry === name;
                  const isAtlasSelected = mode === 'atlas' && selectedAtlasCountry === name;

                  let fill = '#1e293b';
                  let stroke = '#334155';
                  let strokeWidth = 0.6;

                  if (mode === 'atlas') {
                    if (isAtlasSelected) {
                      fill = '#f59e0b';
                      stroke = '#fef3c7';
                      strokeWidth = 1.4;
                    } else if (isTarget) {
                      fill = isHovered ? '#3b82f6' : '#1d4ed8';
                      stroke = '#93c5fd';
                      strokeWidth = 0.9;
                    } else if (isHovered) {
                      fill = '#334155';
                    }
                  } else {
                    if (isAnsweredExpected) {
                      fill = '#10b981';
                      stroke = '#ecfdf5';
                      strokeWidth = 1.6;
                    } else if (isAnsweredWrongClick) {
                      fill = '#ef4444';
                      stroke = '#fee2e2';
                      strokeWidth = 1.5;
                    } else if (isHighlightedTarget) {
                      fill = '#f59e0b';
                      stroke = '#fef3c7';
                      strokeWidth = 1.6;
                    } else if (status === 'correct') {
                      fill = '#065f46';
                      stroke = '#34d399';
                      strokeWidth = 0.9;
                    } else if (status === 'missed') {
                      fill = '#7f1d1d';
                      stroke = '#f87171';
                      strokeWidth = 0.9;
                    } else if (isTarget) {
                      fill = isHovered && mode === 'click-map' ? '#475569' : '#283548';
                      stroke = '#64748b';
                      strokeWidth = 0.8;
                    } else if (isHovered && mode === 'click-map') {
                      fill = '#334155';
                    }
                  }

                  return (
                    <path
                      key={`${name}-${idx}`}
                      d={d}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                      className={mode === 'click-map' || mode === 'atlas' ? 'cursor-pointer transition-colors duration-150' : ''}
                      onMouseEnter={() => setHoveredCountry(name)}
                      onMouseLeave={() => setHoveredCountry(null)}
                      onClick={() => handleCountryClick(name)}
                    />
                  );
                })}
              </g>
            </svg>
          </div>
        </div>

        {/* Right Control & Question Panel */}
        <div className="lg:col-span-4 rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between gap-4">
          {mode === 'atlas' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h4 className="font-bold text-white text-sm">Study Atlas Mode</h4>
                <span className="text-xs text-slate-400 tabular-nums">{resolvedTargets.length} targets</span>
              </div>
              {selectedAtlasInfo ? (
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-1.5">
                  <div className="text-base font-bold text-amber-400">{selectedAtlasInfo.name}</div>
                  <div className="text-xs text-slate-300 leading-relaxed">{selectedAtlasInfo.clue}</div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Blue countries are on this quiz. Click any country on the map or pick one below to locate and review it:
                </p>
              )}
              <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                {resolvedTargets.map((t) => (
                  <button
                    key={t.atlasName}
                    type="button"
                    onClick={() => setSelectedAtlasCountry(t.atlasName)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition ${
                      selectedAtlasCountry === t.atlasName
                        ? 'bg-amber-600/20 border-amber-500 text-amber-200 font-semibold'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-semibold">{t.displayLabel}</div>
                    {t.clue && <div className="text-[11px] text-slate-400 mt-0.5">{t.clue}</div>}
                  </button>
                ))}
              </div>
            </div>
          ) : roundDone ? (
            <div className="text-center space-y-4 my-auto py-6">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-white">Map Quiz Complete</h4>
                <p className="text-sm text-slate-300 mt-1 tabular-nums">
                  Score: <span className="font-bold text-amber-400">{score.correct}</span> / {score.total} (
                  {Math.round((score.correct / Math.max(1, score.total)) * 100)}%)
                </p>
              </div>
              <button
                type="button"
                onClick={startRound}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> Restart Map Quiz
              </button>
            </div>
          ) : currentTarget ? (
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-3 tabular-nums">
                  <span>
                    Question {currentIdx + 1} of {roundQueue.length}
                  </span>
                  <span className="text-amber-400 font-semibold">
                    Score: {score.correct}/{score.total}
                  </span>
                </div>

                {mode === 'click-map' ? (
                  <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2">
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-400" /> Locate on the map:
                    </div>
                    <div className="text-2xl font-bold text-white font-display">
                      {currentTarget.displayLabel}
                    </div>
                    {currentTarget.clue && (
                      <div className="text-xs text-slate-400 pt-1">Clue: {currentTarget.clue}</div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">
                      <div className="text-xs text-slate-400">Which country is highlighted in gold?</div>
                      {currentTarget.clue && (
                        <div className="text-xs text-amber-300/90 mt-1.5">Hint: {currentTarget.clue}</div>
                      )}
                    </div>
                    <div className="space-y-2">
                      {multipleChoiceOptions.map((opt) => {
                        const isExpected = answeredState?.expectedName === opt.atlasName;
                        const isWrongClick =
                          answeredState && !answeredState.isCorrect && answeredState.clickedName === opt.atlasName;
                        return (
                          <button
                            key={opt.atlasName}
                            type="button"
                            disabled={answeredState !== null}
                            onClick={() => handleIdentifyOption(opt.atlasName)}
                            className={`w-full text-left px-4 py-2.5 rounded-xl border text-xs font-semibold transition ${
                              answeredState
                                ? isExpected
                                  ? 'border-emerald-500 bg-emerald-950/30 text-emerald-300'
                                  : isWrongClick
                                  ? 'border-rose-500 bg-rose-950/30 text-rose-300'
                                  : 'border-slate-800 bg-slate-950/50 text-slate-500'
                                : 'border-slate-800 bg-slate-950 text-slate-200 hover:border-amber-500/60'
                            }`}
                          >
                            {opt.displayLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {answeredState && (
                  <div
                    className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                      answeredState.isCorrect
                        ? 'border-emerald-500/50 bg-emerald-950/20 text-emerald-300'
                        : 'border-rose-500/50 bg-rose-950/20 text-rose-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      {answeredState.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" /> Correct! That is {currentTarget.displayLabel}.
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 shrink-0" /> You clicked {answeredState.clickedName}. Correct location is highlighted in green ({currentTarget.displayLabel}).
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                {answeredState && (
                  <button
                    type="button"
                    onClick={handleNextTarget}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition"
                  >
                    {currentIdx + 1 >= roundQueue.length ? 'See Final Map Score' : 'Next Country'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={startRound}
                  className="w-full py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Round
                </button>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 py-8 text-center">
              No map targets loaded for this region yet.
            </div>
          )}

          {/* Custom Region Map Quiz Generator */}
          {onGenerateCustomMap && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!customRegionInput.trim() || isGeneratingMap) return;
                await onGenerateCustomMap(customRegionInput.trim());
                setCustomRegionInput('');
              }}
              className="pt-3 border-t border-slate-800 space-y-2"
            >
              <label className="text-[11px] font-medium text-slate-400 block">
                Build a custom map quiz for any part of the world:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customRegionInput}
                  onChange={(e) => setCustomRegionInput(e.target.value)}
                  placeholder="e.g. Balkans, Southeast Asia, Central America"
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  disabled={isGeneratingMap || !customRegionInput.trim()}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-amber-600 disabled:opacity-50 text-xs font-semibold text-white transition whitespace-nowrap flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isGeneratingMap ? 'Building...' : 'Build Map'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
