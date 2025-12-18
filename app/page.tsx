'use client'

import { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import {
  ChevronDown, ChevronUp, Download, RotateCw,
  Zap, Database, Bot, Cpu, Calendar, Users,
  ArrowRight, AlertCircle, DollarSign, TrendingDown,
  Sun, Moon, Send
} from 'react-icons/fa'

// Agent IDs from orchestrator
const COORDINATOR_AGENT_ID = '6944621cd9c1eef9bdbd3033'

// Type definitions
interface ArchitectureSummary {
  pattern_type: string
  description: string
}

interface DesignedAgent {
  name: string
  description: string
}

interface CostItem {
  item: string
  details: string
  monthly_estimate: string
}

interface ModelRecommendation {
  name: string
  rationale: string
}

interface CoordinatorResponse {
  architecture_summary: ArchitectureSummary
  designed_agents: DesignedAgent[]
  cost_breakdown: CostItem[]
  estimated_monthly_operational_cost: string
  model_recommendations: ModelRecommendation[]
  optimization_suggestions: string[]
}

interface CalculatorState {
  loading: boolean
  error: string | null
  response: CoordinatorResponse | null
}

// Example prompts for dropdown
const EXAMPLE_PROMPTS = [
  'AI customer support chatbot with knowledge base',
  'Multi-language document translation agent',
  'AI-powered email classification system',
  'Customer sentiment analysis dashboard',
  'Real-time chat monitoring system'
]

// Utility functions
const parseMoneyString = (str: string): number => {
  const match = str.replace(/[^0-9.-]/g, '')
  return parseFloat(match) || 0
}

const formatCurrency = (num: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(num)
}

const calculateAdjustedCost = (
  baseMonthly: number,
  baseSessions: number,
  adjustedSessions: number
): number => {
  const ratio = adjustedSessions / baseSessions
  return baseMonthly * ratio
}

// Header Component
function Header({ theme, setTheme }: { theme: string; setTheme: (t: string) => void }) {
  return (
    <div className="sticky top-0 z-50 border-b border-blue-900/20 bg-gray-900/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Zap className="text-blue-500" size={28} />
          <h1 className="text-2xl font-bold text-white">Lyzr Credit Calculator</h1>
        </div>
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 hover:bg-gray-800 rounded-lg transition"
        >
          {theme === 'dark' ? (
            <Sun className="text-yellow-400" size={20} />
          ) : (
            <Moon className="text-gray-400" size={20} />
          )}
        </button>
      </div>
    </div>
  )
}

// Input Panel Component
function InputPanel({
  input,
  setInput,
  onSubmit,
  loading,
  onSelectExample,
}: {
  input: string
  setInput: (value: string) => void
  onSubmit: () => void
  loading: boolean
  onSelectExample: (text: string) => void
}) {
  const charCount = input.length
  const maxChars = 500

  return (
    <Card className="border-blue-900/30 bg-gray-800/50">
      <CardHeader>
        <CardTitle className="text-white">Describe Your Application</CardTitle>
        <CardDescription>
          Tell us about your AI application idea and we'll calculate costs
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-gray-300">Problem Statement</label>
            <span className={`text-xs ${charCount > maxChars ? 'text-red-400' : 'text-gray-400'}`}>
              {charCount}/{maxChars}
            </span>
          </div>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, maxChars))}
            placeholder="Describe your app idea..."
            className="min-h-[120px] bg-gray-900/50 border-blue-900/30 text-white placeholder:text-gray-500"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-300">Quick Examples</label>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => onSelectExample(prompt)}
                className="text-xs px-3 py-1.5 rounded-full bg-blue-900/20 hover:bg-blue-900/40 text-blue-300 border border-blue-900/30 transition"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <Button
          onClick={onSubmit}
          disabled={loading || charCount === 0}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
        >
          {loading ? (
            <>
              <Zap className="mr-2 animate-spin" size={16} />
              Calculating Costs...
            </>
          ) : (
            <>
              <Send className="mr-2" size={16} />
              Calculate Costs
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}

// Architecture Output Component
function ArchitecturePanel({ response }: { response: CoordinatorResponse }) {
  const patternIcons: Record<string, React.ReactNode> = {
    'single': <Bot className="text-blue-400" size={16} />,
    'manager-subagent': <Cpu className="text-purple-400" size={16} />,
    'multiple': <Users className="text-green-400" size={16} />,
  }

  const getPatternColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'single':
        return 'bg-blue-900/20 border-blue-900/40 text-blue-300'
      case 'manager-subagent':
        return 'bg-purple-900/20 border-purple-900/40 text-purple-300'
      default:
        return 'bg-green-900/20 border-green-900/40 text-green-300'
    }
  }

  return (
    <Card className="border-blue-900/30 bg-gray-800/50">
      <CardHeader>
        <CardTitle className="text-white">Recommended Architecture</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className={`p-4 rounded-lg border ${getPatternColor(response.architecture_summary.pattern_type)}`}>
          <div className="flex items-center gap-2 mb-2">
            {patternIcons[response.architecture_summary.pattern_type.toLowerCase()] || patternIcons['single']}
            <span className="font-semibold">{response.architecture_summary.pattern_type}</span>
          </div>
          <p className="text-sm leading-relaxed">
            {response.architecture_summary.description}
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold text-white">Designed Agents ({response.designed_agents.length})</h3>
          <div className="space-y-2">
            {response.designed_agents.map((agent, idx) => (
              <div key={idx} className="p-3 bg-gray-900/30 rounded-lg border border-gray-700/30">
                <p className="font-medium text-blue-300">{agent.name}</p>
                <p className="text-sm text-gray-400 mt-1">{agent.description}</p>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Cost Breakdown Component
function CostBreakdownPanel({ response }: { response: CoordinatorResponse }) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0)

  const totalMonthly = response.cost_breakdown.reduce(
    (sum, item) => sum + parseMoneyString(item.monthly_estimate),
    0
  )

  return (
    <Card className="border-blue-900/30 bg-gray-800/50">
      <CardHeader>
        <CardTitle className="text-white">Cost Breakdown</CardTitle>
        <CardDescription>
          Estimated monthly operational costs
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {response.cost_breakdown.map((item, idx) => (
          <div key={idx} className="border border-gray-700/30 rounded-lg overflow-hidden">
            <button
              onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
              className="w-full px-4 py-3 bg-gray-900/30 hover:bg-gray-900/50 flex items-center justify-between transition"
            >
              <div className="flex-1 text-left">
                <p className="font-medium text-white">{item.item}</p>
                <p className="text-sm text-blue-400 font-semibold">{item.monthly_estimate}</p>
              </div>
              {expandedIdx === idx ? (
                <ChevronUp className="text-gray-400" size={18} />
              ) : (
                <ChevronDown className="text-gray-400" size={18} />
              )}
            </button>
            {expandedIdx === idx && (
              <div className="px-4 py-3 bg-gray-900/20 border-t border-gray-700/30">
                <p className="text-sm text-gray-300">{item.details}</p>
              </div>
            )}
          </div>
        ))}

        <Separator className="bg-gray-700/30 my-4" />

        <div className="bg-blue-900/20 border border-blue-900/40 rounded-lg p-4">
          <p className="text-sm text-gray-400 mb-1">Estimated Monthly Operational Cost</p>
          <p className="text-3xl font-bold text-blue-400">
            {response.estimated_monthly_operational_cost}
          </p>
          <p className="text-xs text-gray-500 mt-2">Based on typical usage patterns</p>
        </div>
      </CardContent>
    </Card>
  )
}

// Model Recommendations Component
function ModelRecommendationsPanel({ response }: { response: CoordinatorResponse }) {
  return (
    <Card className="border-blue-900/30 bg-gray-800/50">
      <CardHeader>
        <CardTitle className="text-white">Recommended Models</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {response.model_recommendations.map((rec, idx) => (
          <div
            key={idx}
            className="p-4 bg-gray-900/30 border border-gray-700/30 rounded-lg hover:border-blue-900/40 transition"
          >
            <p className="font-semibold text-blue-300">{rec.name}</p>
            <p className="text-sm text-gray-400 mt-2">{rec.rationale}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

// Optimization Suggestions Component
function OptimizationPanel({ response }: { response: CoordinatorResponse }) {
  return (
    <Card className="border-blue-900/30 bg-gray-800/50">
      <CardHeader>
        <CardTitle className="text-white">Cost Optimization Tips</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {response.optimization_suggestions.map((suggestion, idx) => (
            <li key={idx} className="flex gap-3">
              <TrendingDown className="text-green-400 flex-shrink-0 mt-0.5" size={16} />
              <span className="text-sm text-gray-300">{suggestion}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

// Adjustment Sliders Component
function AdjustmentSlidersPanel({
  sessions,
  setSessions,
  queriesPerSession,
  setQueriesPerSession,
  kbDocuments,
  setKbDocuments,
}: {
  sessions: number
  setSessions: (value: number) => void
  queriesPerSession: number
  setQueriesPerSession: (value: number) => void
  kbDocuments: number
  setKbDocuments: (value: number) => void
}) {
  return (
    <Card className="border-blue-900/30 bg-gray-800/50">
      <CardHeader>
        <CardTitle className="text-white">Adjust Estimates</CardTitle>
        <CardDescription>
          Recalculate costs based on your expected usage
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
              <Calendar size={16} className="text-blue-400" />
              Daily Sessions
            </label>
            <span className="text-lg font-semibold text-blue-400">{sessions}</span>
          </div>
          <Slider
            value={[sessions]}
            onValueChange={(v) => setSessions(v[0])}
            min={1}
            max={1000}
            step={10}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>1</span>
            <span>1000</span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
              <Send size={16} className="text-purple-400" />
              Queries Per Session
            </label>
            <span className="text-lg font-semibold text-purple-400">{queriesPerSession}</span>
          </div>
          <Slider
            value={[queriesPerSession]}
            onValueChange={(v) => setQueriesPerSession(v[0])}
            min={1}
            max={50}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>1</span>
            <span>50</span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
              <Database size={16} className="text-green-400" />
              KB Documents
            </label>
            <span className="text-lg font-semibold text-green-400">{kbDocuments}</span>
          </div>
          <Slider
            value={[kbDocuments]}
            onValueChange={(v) => setKbDocuments(v[0])}
            min={1}
            max={100}
            step={5}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>1</span>
            <span>100</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Action Buttons Component
function ActionButtons({
  response,
  onClear,
  loading,
}: {
  response: CoordinatorResponse | null
  onClear: () => void
  loading: boolean
}) {
  const handleExport = () => {
    if (!response) return

    const data = {
      timestamp: new Date().toISOString(),
      architecture: response.architecture_summary,
      agents: response.designed_agents,
      costBreakdown: response.cost_breakdown,
      estimatedMonthlyCost: response.estimated_monthly_operational_cost,
      recommendations: response.model_recommendations,
      optimizations: response.optimization_suggestions,
    }

    const json = JSON.stringify(data, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lyzr-estimate-${new Date().getTime()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-wrap gap-3">
      {response && (
        <>
          <Button
            onClick={handleExport}
            variant="outline"
            className="border-blue-900/30 hover:bg-blue-900/20"
          >
            <Download className="mr-2" size={16} />
            Download Estimate
          </Button>
          <Button
            onClick={onClear}
            disabled={loading}
            variant="outline"
            className="border-red-900/30 hover:bg-red-900/20"
          >
            <RotateCw className="mr-2" size={16} />
            Clear
          </Button>
        </>
      )}
    </div>
  )
}

// Error Display Component
function ErrorDisplay({ error, onDismiss }: { error: string; onDismiss: () => void }) {
  return (
    <Card className="border-red-900/30 bg-red-900/10">
      <CardContent className="pt-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-red-400 flex-shrink-0 mt-0.5" size={20} />
          <div className="flex-1">
            <p className="font-semibold text-red-400">Calculation Error</p>
            <p className="text-sm text-red-300 mt-1">{error}</p>
          </div>
          <button
            onClick={onDismiss}
            className="text-red-400 hover:text-red-300 transition"
          >
            ✕
          </button>
        </div>
      </CardContent>
    </Card>
  )
}

// Main HomePage Component
export default function HomePage() {
  const [theme, setTheme] = useState('dark')
  const [input, setInput] = useState('AI customer support chatbot with knowledge base')
  const [sessions, setSessions] = useState(500)
  const [queriesPerSession, setQueriesPerSession] = useState(10)
  const [kbDocuments, setKbDocuments] = useState(50)
  const [state, setState] = useState<CalculatorState>({
    loading: false,
    error: null,
    response: null,
  })

  const handleCalculate = async () => {
    if (!input.trim()) return

    setState({ loading: true, error: null, response: null })

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_id: COORDINATOR_AGENT_ID,
          message: input,
          session_id: 'credit-calc-session',
          user_id: 'calculator-user',
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        setState({
          loading: false,
          error: null,
          response: data.response as CoordinatorResponse,
        })
      } else {
        setState({
          loading: false,
          error: data.error || 'Failed to calculate costs. Please try again.',
          response: null,
        })
      }
    } catch (err) {
      setState({
        loading: false,
        error: 'Network error. Please check your connection and try again.',
        response: null,
      })
    }
  }

  const handleSelectExample = (text: string) => {
    setInput(text)
  }

  const handleClear = () => {
    setInput('')
    setState({ loading: false, error: null, response: null })
    setSessions(500)
    setQueriesPerSession(10)
    setKbDocuments(50)
  }

  return (
    <div className={theme === 'dark' ? 'dark' : 'light'}>
      <div className="min-h-screen bg-gray-900 text-white">
        <Header theme={theme} setTheme={setTheme} />

        <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
          {/* Input Section */}
          <InputPanel
            input={input}
            setInput={setInput}
            onSubmit={handleCalculate}
            loading={state.loading}
            onSelectExample={handleSelectExample}
          />

          {/* Error Display */}
          {state.error && (
            <ErrorDisplay
              error={state.error}
              onDismiss={() => setState({ ...state, error: null })}
            />
          )}

          {/* Results Section */}
          {state.response && (
            <div className="space-y-8">
              {/* Summary Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="border-blue-900/30 bg-gray-800/50">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <Bot className="mx-auto text-blue-400 mb-2" size={24} />
                      <p className="text-2xl font-bold text-white">
                        {state.response.designed_agents.length}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">Agents</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-green-900/30 bg-gray-800/50">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <Database className="mx-auto text-green-400 mb-2" size={24} />
                      <p className="text-2xl font-bold text-white">1</p>
                      <p className="text-xs text-gray-400 mt-1">Knowledge Base</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-purple-900/30 bg-gray-800/50">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <DollarSign className="mx-auto text-purple-400 mb-2" size={24} />
                      <p className="text-2xl font-bold text-white">
                        {state.response.estimated_monthly_operational_cost}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">Monthly Est.</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-orange-900/30 bg-gray-800/50">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <Zap className="mx-auto text-orange-400 mb-2" size={24} />
                      <p className="text-2xl font-bold text-white">Moderate</p>
                      <p className="text-xs text-gray-400 mt-1">Complexity</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Main Content Tabs */}
              <Tabs defaultValue="architecture" className="w-full">
                <TabsList className="grid w-full grid-cols-4 bg-gray-800/50 border border-blue-900/30">
                  <TabsTrigger value="architecture">Architecture</TabsTrigger>
                  <TabsTrigger value="costs">Cost Breakdown</TabsTrigger>
                  <TabsTrigger value="models">Models</TabsTrigger>
                  <TabsTrigger value="optimize">Optimize</TabsTrigger>
                </TabsList>

                <TabsContent value="architecture" className="space-y-6">
                  <ArchitecturePanel response={state.response} />
                </TabsContent>

                <TabsContent value="costs" className="space-y-6">
                  <CostBreakdownPanel response={state.response} />
                </TabsContent>

                <TabsContent value="models" className="space-y-6">
                  <ModelRecommendationsPanel response={state.response} />
                </TabsContent>

                <TabsContent value="optimize" className="space-y-6">
                  <OptimizationPanel response={state.response} />
                </TabsContent>
              </Tabs>

              {/* Adjustment Sliders */}
              <AdjustmentSlidersPanel
                sessions={sessions}
                setSessions={setSessions}
                queriesPerSession={queriesPerSession}
                setQueriesPerSession={setQueriesPerSession}
                kbDocuments={kbDocuments}
                setKbDocuments={setKbDocuments}
              />

              {/* Action Buttons */}
              <ActionButtons
                response={state.response}
                onClear={handleClear}
                loading={state.loading}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
