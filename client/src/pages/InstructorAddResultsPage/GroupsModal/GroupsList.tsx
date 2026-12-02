import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
    Box,
    createStyles,
    Divider,
    Grid,
    IconButton,
    makeStyles,
    Theme,
    Tooltip,
    Typography,
} from '@material-ui/core';
import ChevronRightIcon from '@material-ui/icons/ChevronRight';
import ChevronLeftIcon from '@material-ui/icons/ChevronLeft';
import EditIcon from '@material-ui/icons/Edit';
import DeleteIcon from '@material-ui/icons/Delete';
import DoneIcon from '@material-ui/icons/Done';
import CloseIcon from '@material-ui/icons/Close';

import { Assessment, AssessmentResult, Group } from '../../../graphql/types';
import { OutlinedTextField } from '../../../components/OutlinedTextField';

import { openGroupsDeleteModal } from './GroupsDeleteModal';
import { useUpdateAssessment } from '../../../operations/mutations/Assessment/updateAssessment';
import { useAssessment } from '../../../operations/queries/Assessment/getAssessment';
import { GroupWithTransferList } from './GroupWithTransferList';
import { NoGroups } from './NoGroups';
import { useAssessments } from '../../../operations/queries/Assessment/getAllAssessments';
import { useAssessmentResults } from '../../../operations/queries/Results/getAssessmentResults';

interface GroupsListProps {
    assessment: Assessment;
    selectedKindergarten: string;
}

export function GroupsList(props: GroupsListProps) {
    const [editMode, setEditMode] = useState(false);
    // Groups have no id, so a group is identified by its index in assessment.groups.
    const [editedIndex, setEditedIndex] = useState<number | null>(null);
    const [draftName, setDraftName] = useState('');
    const [groupTransferList, setGroupTransferList] = useState<number | null>(null);
    const { updateAssessment, isUpdatePending } = useUpdateAssessment();
    const { refetchAssessment } = useAssessment(props.assessment._id);
    const { assessments } = useAssessments({ withChildren: true });

    const { t } = useTranslation();

    const classes = useStyles();

    const sortedGroups = props.assessment.groups
        .map((group, index) => ({ group, index }))
        .filter(({ group }) => group.kindergartenId === props.selectedKindergarten)
        .sort((a, b) => (a.group.group < b.group.group ? -1 : 1));

    const currentAssessment = assessments.find((a) => a._id === props.assessment._id);

    const currentChildren =
        currentAssessment?.kindergartens
            .filter((k) => !!k.kindergarten)
            .find((k) => k.kindergarten?._id === props.selectedKindergarten)?.kindergarten!.children || [];

    const { kindergartenResults } = useAssessmentResults(props.selectedKindergarten, props.assessment._id);

    if (!currentAssessment) return null;

    if (sortedGroups.length === 0) return <NoGroups />;

    return (
        <Grid container direction="column" alignItems="center" xs={12}>
            <Grid container direction="row" justifyContent="space-between" alignItems="center" xs={12}>
                <Typography variant="subtitle2">{t('groupsModal.group-name')}</Typography>
                <Tooltip title={<>{t('groupsModal.edit-groups')}</>}>
                    <IconButton
                        size="small"
                        onClick={() => {
                            setEditMode(!editMode);
                            setEditedIndex(null);
                        }}
                    >
                        <EditIcon color={editMode ? 'secondary' : 'disabled'} />
                    </IconButton>
                </Tooltip>
            </Grid>
            <Box mt={2} />
            {sortedGroups.map(({ group, index }) => {
                const isGroupDisabled = isUpdatePending || areChildrenAssingedToGroup(group, kindergartenResults);

                return (
                    <Box key={index} width="100%">
                        <Divider />
                        <Box
                            display="flex"
                            width="100%"
                            flexDirection="row"
                            justifyContent="space-between"
                            alignItems="center"
                            className={classes.row}
                        >
                            {editedIndex === index ? (
                                <Box
                                    display="flex"
                                    width="60%"
                                    flexDirection="row"
                                    justifyContent="space-between"
                                    alignItems="center"
                                >
                                    <OutlinedTextField
                                        value={draftName}
                                        label={t('groupsModal.group-name').toString()}
                                        onChange={setDraftName}
                                        options={{ autoFocus: true }}
                                    />
                                    <Tooltip title={<>{t('groupsModal.save')}</>}>
                                        <span>
                                            <IconButton
                                                size="small"
                                                onClick={onGroupChange}
                                                disabled={!isDraftNameValid()}
                                            >
                                                <DoneIcon
                                                    color={isDraftNameValid() ? 'primary' : 'disabled'}
                                                    className={classes.button}
                                                />
                                            </IconButton>
                                        </span>
                                    </Tooltip>
                                    <Tooltip title={<>{t('groupsModal.close')}</>}>
                                        <IconButton size="small" onClick={() => setEditedIndex(null)}>
                                            <CloseIcon color="disabled" className={classes.button} />
                                        </IconButton>
                                    </Tooltip>
                                </Box>
                            ) : (
                                <GroupWithTransferList
                                    isOpen={groupTransferList === index}
                                    group={group}
                                    childrenList={currentChildren}
                                    results={kindergartenResults}
                                    assessmentId={currentAssessment._id}
                                />
                            )}
                            {editMode ? (
                                <div>
                                    <Tooltip title={<>{t('groupsModal.edit')}</>}>
                                        <IconButton
                                            size="small"
                                            disabled={isUpdatePending}
                                            onClick={() => {
                                                setEditedIndex(index);
                                                setDraftName(group.group);
                                            }}
                                        >
                                            <EditIcon color={isUpdatePending ? 'disabled' : 'inherit'} />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip
                                        title={
                                            <>
                                                {isGroupDisabled
                                                    ? t('groupsModal.group-with-children-message')
                                                    : t('groupsModal.delete')}
                                            </>
                                        }
                                    >
                                        <span>
                                            <IconButton
                                                size="small"
                                                disabled={isGroupDisabled}
                                                onClick={() => onGroupDelete(group, index)}
                                            >
                                                <DeleteIcon color={isGroupDisabled ? 'disabled' : 'inherit'} />
                                            </IconButton>
                                        </span>
                                    </Tooltip>
                                </div>
                            ) : (
                                <IconButton
                                    size="small"
                                    onClick={() => setGroupTransferList((prev) => (prev === index ? null : index))}
                                >
                                    {groupTransferList === index ? (
                                        <ChevronRightIcon className={classes.icon} />
                                    ) : (
                                        <ChevronLeftIcon className={classes.icon} />
                                    )}
                                </IconButton>
                            )}
                        </Box>
                    </Box>
                );
            })}
        </Grid>
    );

    function onGroupDelete(group: Group, groupIndex: number) {
        openGroupsDeleteModal(group).then((response) => {
            if (!response.decision?.accepted) return;

            updateAssessment(props.assessment._id, {
                groups: normalizeGroups(props.assessment.groups.filter((_, i) => i !== groupIndex)),
            }).then(refetchAssessment);
        });
    }

    function isDraftNameValid() {
        if (editedIndex === null) return false;

        const name = draftName.trim();
        const edited = props.assessment.groups[editedIndex];

        if (!name || !edited) return false;

        return !props.assessment.groups.some(
            (g, i) => i !== editedIndex && g.kindergartenId === edited.kindergartenId && g.group === name,
        );
    }

    function onGroupChange() {
        if (editedIndex === null || !isDraftNameValid()) return;

        const name = draftName.trim();

        updateAssessment(props.assessment._id, {
            groups: normalizeGroups(
                props.assessment.groups.map((g, i) => (i === editedIndex ? { ...g, group: name } : g)),
            ),
        })
            .then(refetchAssessment)
            .then(() => setEditedIndex(null));
    }

    function normalizeGroups(groups: Group[]) {
        return groups.map(({ group: name, kindergartenId }) => ({ group: name, kindergartenId }));
    }

    function areChildrenAssingedToGroup(group: Group, results: AssessmentResult[]) {
        return !!results.find((r) => r.firstMeasurementGroup === group.group);
    }
}
const useStyles = makeStyles((theme: Theme) =>
    createStyles({
        row: {
            padding: theme.spacing(2, 0),
        },
        icon: {
            color: theme.palette.text.secondary,
        },
        button: {
            margin: theme.spacing(1),
        },
    }),
);
