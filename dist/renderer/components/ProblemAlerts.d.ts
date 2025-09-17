import React from 'react';
import { ProblemDetectionResult, AudioProblem } from '../../audio/types';
interface ProblemAlertsProps {
    problems: ProblemDetectionResult[];
    onDismissAlert?: (problem: AudioProblem) => void;
    onAutoFix?: (problem: AudioProblem) => void;
}
declare const ProblemAlerts: React.FC<ProblemAlertsProps>;
export default ProblemAlerts;
