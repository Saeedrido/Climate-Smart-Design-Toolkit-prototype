// Recommendation service — deterministic rule-based recommendations
import type { Project, AnalysisResult, Recommendation } from '@/types'
import { MockAnalysisService } from '@/services/mock-analysis.service'

export class RecommendationService {
  generate(project: Project, result: AnalysisResult): Recommendation[] {
    const service = new MockAnalysisService(project.id)
    return service.generateRecommendations(project, result)
  }
}

export const recommendationService = new RecommendationService()
