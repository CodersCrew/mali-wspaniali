import { Box, createStyles, makeStyles, Theme, Typography } from '@material-ui/core';
import { useTranslation } from 'react-i18next';

import { AssessmentResult } from '@app/graphql/types';
import { useResult } from '@app/operations/queries/Results/getResult';
import { parseDateToAge } from '@app/utils/parseDateToAge';
import { ResultComparison } from './ResultComparison';
import { TestSummary } from './TestSummary';
import { ResultContext } from './context';
import { TestDetails } from './TestDetails';
import { ResultEmptyView } from './ResultEmptyView';

const PARAM_NAMES = ['run', 'pendelumRun', 'throw', 'jump'] as const;

// Scoring norms exist only for children aged 2-7 at the time of the assessment.
// Outside that range the server returns null params and the result cannot be scored.
export function hasAllParams(result: Pick<AssessmentResult, 'currentParams'>) {
    return PARAM_NAMES.every((name) => !!result.currentParams?.[name]);
}

export function ResultPreview(props: { resultId: string }) {
    const { result } = useResult(props.resultId);

    if (!result) return <></>;

    if (!isFirstMeasurementDone() && !isLastMeasurementDone()) return <ResultEmptyView childId={result.child._id} />;

    if (!hasAllParams(result)) return <ResultNoParamsView age={getAgeAtAssessment(result)} />;

    return (
        <ResultContext.Provider value={result}>
            {isFirstMeasurementDone() && <SingleTest prefix="first" />}
            {isLastMeasurementDone() && <SingleTest prefix="last" />}
            {isFirstMeasurementDone() && isLastMeasurementDone() && <ResultComparison />}
        </ResultContext.Provider>
    );

    function isFirstMeasurementDone() {
        if (!result) return;

        return result.assessment.firstMeasurementStatus === 'done';
    }

    function isLastMeasurementDone() {
        if (!result) return;

        return result.assessment.lastMeasurementStatus === 'done';
    }
}

// Same age calculation as the server uses to pick the norms (count_params.ts).
function getAgeAtAssessment(result: AssessmentResult): number | undefined {
    const { birthYear, birthQuarter } = result.child;
    const measurementDate = new Date(result.assessment.firstMeasurementStartDate);

    if (birthYear == null || birthQuarter == null || Number.isNaN(measurementDate.getTime())) return undefined;

    const age = parseDateToAge(birthYear, birthQuarter, measurementDate);

    return age >= 0 ? age : undefined;
}

function ResultNoParamsView({ age }: { age?: number }) {
    const { t } = useTranslation();
    const T_PREFIX = 'child-profile.results-no-params-view';

    return (
        <Box display="flex" flexDirection="column" alignItems="center" textAlign="center" mt={2} mb={4} mx={2}>
            <Typography variant="h3" gutterBottom>
                {t(`${T_PREFIX}.title`)}
            </Typography>
            <Typography variant="body1">
                {age === undefined
                    ? t(`${T_PREFIX}.description-unknown-age`)
                    : t(`${T_PREFIX}.description`, { age: t(`${T_PREFIX}.age`, { count: age }) })}
            </Typography>
        </Box>
    );
}

function SingleTest(props: { prefix: string }) {
    const classes = useStyles();

    return (
        <section className={classes.container}>
            <TestSummary {...props} />
            <TestDetails {...props} />
        </section>
    );
}

const useStyles = makeStyles((theme: Theme) =>
    createStyles({
        container: {
            display: 'flex',
            padding: `${theme.spacing(2)}px 0`,
            [theme.breakpoints.down('sm')]: {
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                maxWidth: '100vw',
            },
        },
    }),
);
