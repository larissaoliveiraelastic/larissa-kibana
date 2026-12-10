/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import { isEmpty } from 'lodash/fp';
import React, { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { EuiFlexGroup, EuiSkeletonText } from '@elastic/eui';
import { FlyoutTemplate } from '@kbn/flyout-template';

import type {
  ExceptionListItemSchema,
  ExceptionListSchema,
} from '@kbn/securitysolution-io-ts-list-types';
import {
  updateExceptionListItemSchema,
  ExceptionListTypeEnum,
} from '@kbn/securitysolution-io-ts-list-types';

import {
  getMalformedMatchesFields,
  hasWrongOperatorWithWildcard,
  hasPartialCodeSignatureEntry,
} from '@kbn/securitysolution-list-utils';
import type { ExceptionsBuilderReturnExceptionItem } from '@kbn/securitysolution-list-utils';

import {
  MalformedMatchesValueCallout,
  WildCardWithWrongOperatorCallout,
  PartialCodeSignatureCallout,
} from '@kbn/securitysolution-exception-list-components';

import type { Moment } from 'moment';
import moment from 'moment';
import { useUserPrivileges } from '../../../../common/components/user_privileges';
import {
  isEqlRule,
  isNewTermsRule,
  isThresholdRule,
} from '../../../../../common/detection_engine/utils';
import type { AlertClosingReason } from '../../../../../common/types';
import { useKibana } from '../../../../common/lib/kibana';

import type { Rule } from '../../../rule_management/logic/types';
import { ExceptionsFlyoutMeta } from '../flyout_components/item_meta_form';
import { ExceptionsLinkedToLists } from '../flyout_components/linked_to_list';
import { ExceptionsLinkedToRule } from '../flyout_components/linked_to_rule';
import { ExceptionItemsFlyoutAlertsActions } from '../flyout_components/alerts_actions';
import { useRuntimeFieldsForBulkClose } from '../flyout_components/alerts_actions/use_runtime_fields_for_bulk_close';
import { useSignalIndexPatterns } from '../flyout_components/alerts_actions/use_signal_index_patterns';
import { ExceptionsConditions } from '../flyout_components/item_conditions';

import { useFetchIndexPatterns } from '../../logic/use_exception_flyout_data';
import { useCloseAlertsFromExceptions } from '../../logic/use_close_alerts';
import { useFindExceptionListReferences } from '../../logic/use_find_references';
import { enrichExceptionItemsForUpdate } from '../flyout_components/utils';
import { ExceptionItemComments } from '../item_comments';
import { createExceptionItemsReducer } from './reducer';
import { useEditExceptionItems } from './use_edit_exception';

import * as i18n from './translations';
import { RULE_EXCEPTION, ENDPOINT_EXCEPTION } from '../../utils/translations';
import { ExceptionsExpireTime } from '../flyout_components/expire_time';
import { RULE_EXCEPTION_CONDITIONS } from '../flyout_components/item_conditions/translations';
import { RULE_EXCEPTION_NAME_LABEL } from '../flyout_components/item_meta_form/translations';
import { EXCEPTION_EXPIRE_TIME_HEADER } from '../flyout_components/expire_time/translations';
import { CLOSE_ALERTS_SECTION_TITLE } from '../flyout_components/alerts_actions/translations';
import { LINKED_TO_LIST_TITLE } from '../flyout_components/linked_to_list/translations';
import { LINKED_TO_RULE_TITLE } from '../flyout_components/linked_to_rule/translations';
import {
  ArtifactConfirmModal,
  CONFIRM_WARNING_MODAL_LABELS,
} from '../../../../management/components/artifact_list_page/components/artifact_confirm_modal';
import * as headerI18n from '../flyout_components/header/translations';
import { useAlertsPrivileges } from '../../../../detections/containers/detection_engine/alerts/use_alerts_privileges';

interface EditExceptionFlyoutProps {
  list: ExceptionListSchema;
  itemToEdit: ExceptionListItemSchema;
  showAlertCloseOptions: boolean;
  rule?: Rule;
  openedFromListDetailPage?: boolean;
  onCancel: (arg: boolean) => void;
  onConfirm: (arg: boolean) => void;
}

const EditExceptionFlyoutComponent: React.FC<EditExceptionFlyoutProps> = ({
  list,
  itemToEdit,
  rule,
  showAlertCloseOptions,
  openedFromListDetailPage,
  onCancel,
  onConfirm,
}): JSX.Element => {
  const {
    docLinks: { links },
  } = useKibana().services;
  const selectedOs = useMemo(() => itemToEdit.os_types, [itemToEdit]);
  const rules = useMemo(() => (rule != null ? [rule] : null), [rule]);
  const listType = useMemo((): ExceptionListTypeEnum => list.type as ExceptionListTypeEnum, [list]);

  const { isLoading, indexPatterns, getExtendedFields } = useFetchIndexPatterns(rules);
  const [isSubmitting, submitEditExceptionItems] = useEditExceptionItems();
  const [isClosingAlerts, closeAlerts] = useCloseAlertsFromExceptions();
  const { read: canReadExceptions } = useUserPrivileges().rulesPrivileges.exceptions;
  const { hasAlertsUpdate } = useAlertsPrivileges();

  const [
    {
      exceptionItems,
      exceptionItemMeta: { name: exceptionItemName },
      newComment,
      commentErrorExists,
      bulkCloseAlerts,
      disableBulkClose,
      bulkCloseIndex,
      closeAlertsReason,
      entryErrorExists,
      expireTime,
      expireErrorExists,
      wildcardWarningExists,
      partialCodeSignatureWarningExists,
      malformedMatchesValueExists,
      malformedMatchesFields,
    },
    dispatch,
  ] = useReducer(createExceptionItemsReducer(), {
    exceptionItems: [itemToEdit],
    exceptionItemMeta: { name: itemToEdit.name },
    newComment: '',
    commentErrorExists: false,
    bulkCloseAlerts: false,
    disableBulkClose: true,
    bulkCloseIndex: undefined,
    closeAlertsReason: undefined,
    entryErrorExists: false,
    expireTime: itemToEdit.expire_time !== undefined ? moment(itemToEdit.expire_time) : undefined,
    expireErrorExists: false,
    wildcardWarningExists: false,
    partialCodeSignatureWarningExists: false,
    malformedMatchesValueExists: false,
    malformedMatchesFields: [],
  });

  const {
    isSignalIndexLoading,
    signalIndexNames,
    isSignalIndexPatternLoading,
    signalIndexPatterns,
    areSignalIndexPatternsReady,
  } = useSignalIndexPatterns();

  const runtimeFieldsResolution = useRuntimeFieldsForBulkClose({
    exceptionListItems: exceptionItems,
    shouldBulkCloseAlert: bulkCloseAlerts,
    sourceIndexPatterns: indexPatterns,
    isSourceIndexPatternsLoading: isLoading,
    alertsIndexPatterns: signalIndexPatterns,
    areAlertsIndexPatternsReady: areSignalIndexPatternsReady,
  });

  const allowLargeValueLists = useMemo((): boolean => {
    if (rule != null) {
      // We'll only block this when we know what rule we're dealing with.
      // When editing an item outside the context of a specific rule,
      // we won't block but should communicate to the user that large value lists
      // won't be applied to all rule types.
      return !isEqlRule(rule.type) && !isThresholdRule(rule.type) && !isNewTermsRule(rule.type);
    } else {
      return true;
    }
  }, [rule]);

  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(wildcardWarningExists);

  const [isLoadingReferences, referenceFetchError, ruleReferences, fetchReferences] =
    useFindExceptionListReferences();

  useEffect(() => {
    if (fetchReferences != null && canReadExceptions) {
      fetchReferences([
        {
          id: list.id,
          listId: list.list_id,
          namespaceType: list.namespace_type,
        },
      ]);
    }
  }, [list, fetchReferences, canReadExceptions]);

  /**
   * Reducer action dispatchers
   * */
  const setExceptionItemsToAdd = useCallback(
    (items: ExceptionsBuilderReturnExceptionItem[]): void => {
      dispatch({
        type: 'setWildcardWithWrongOperator',
        warningExists: hasWrongOperatorWithWildcard(items),
      });
      dispatch({
        type: 'setPartialCodeSignature',
        warningExists: hasPartialCodeSignatureEntry(items),
      });
      const fields = getMalformedMatchesFields(items);
      dispatch({ type: 'setMalformedMatchesValue', fields });
      dispatch({
        type: 'setExceptionItems',
        items,
      });
    },
    [dispatch]
  );

  const setExceptionItemMeta = useCallback(
    (value: [string, string]): void => {
      dispatch({
        type: 'setExceptionItemMeta',
        value,
      });
    },
    [dispatch]
  );

  const setComment = useCallback(
    (comment: string): void => {
      dispatch({
        type: 'setComment',
        comment,
      });
    },
    [dispatch]
  );

  const setCommentError = useCallback(
    (errorExists: boolean): void => {
      dispatch({
        type: 'setCommentError',
        errorExists,
      });
    },
    [dispatch]
  );

  const setBulkCloseAlerts = useCallback(
    (bulkClose: boolean): void => {
      dispatch({
        type: 'setBulkCloseAlerts',
        bulkClose,
      });
    },
    [dispatch]
  );

  const setDisableBulkCloseAlerts = useCallback(
    (disableBulkCloseAlerts: boolean): void => {
      dispatch({
        type: 'setDisableBulkCloseAlerts',
        disableBulkCloseAlerts,
      });
    },
    [dispatch]
  );

  const setBulkCloseIndex = useCallback(
    (index: string[] | undefined): void => {
      dispatch({
        type: 'setBulkCloseIndex',
        bulkCloseIndex: index,
      });
    },
    [dispatch]
  );

  const setCloseAlertsReason = useCallback(
    (reason?: AlertClosingReason): void => {
      dispatch({
        type: 'setCloseAlertsReason',
        reason,
      });
    },
    [dispatch]
  );

  const setConditionsValidationError = useCallback(
    (errorExists: boolean): void => {
      dispatch({
        type: 'setConditionValidationErrorExists',
        errorExists,
      });
    },
    [dispatch]
  );

  const setExpireTime = useCallback(
    (exceptionExpireTime: Moment | undefined): void => {
      dispatch({
        type: 'setExpireTime',
        expireTime: exceptionExpireTime,
      });
    },
    [dispatch]
  );

  const setExpireError = useCallback(
    (errorExists: boolean): void => {
      dispatch({
        type: 'setExpireError',
        errorExists,
      });
    },
    [dispatch]
  );

  const handleCloseFlyout = useCallback((): void => {
    onCancel(false);
  }, [onCancel]);

  const areItemsReadyForUpdate = useCallback(
    (items: ExceptionsBuilderReturnExceptionItem[]): items is ExceptionListItemSchema[] => {
      return items.every((item) => updateExceptionListItemSchema.is(item));
    },
    []
  );

  const handleSubmitException = useCallback(async (): Promise<void> => {
    if (submitEditExceptionItems == null) return;

    try {
      const items = enrichExceptionItemsForUpdate({
        itemName: exceptionItemName,
        commentToAdd: newComment,
        listType,
        selectedOs: itemToEdit.os_types,
        expireTime,
        items: exceptionItems,
      });

      if (areItemsReadyForUpdate(items)) {
        await submitEditExceptionItems({
          itemsToUpdate: items,
        });

        const ruleDefaultRule = rule != null ? [rule.rule_id] : [];
        const referencedRules =
          ruleReferences != null
            ? ruleReferences[list.list_id].referenced_rules.map(({ rule_id: ruleId }) => ruleId)
            : [];
        const ruleIdsForBulkClose =
          listType === ExceptionListTypeEnum.RULE_DEFAULT ? ruleDefaultRule : referencedRules;

        if (closeAlerts != null && !isEmpty(ruleIdsForBulkClose) && bulkCloseAlerts) {
          await closeAlerts({
            ruleStaticIds: ruleIdsForBulkClose,
            exceptionItems: items,
            bulkCloseIndex,
            runtimeFields: runtimeFieldsResolution.runtimeFields,
            reason: closeAlertsReason,
          });
        }

        onConfirm(true);
      }
    } catch (e) {
      onCancel(false);
    }
  }, [
    submitEditExceptionItems,
    exceptionItemName,
    newComment,
    listType,
    itemToEdit.os_types,
    exceptionItems,
    areItemsReadyForUpdate,
    rule,
    ruleReferences,
    list.list_id,
    closeAlerts,
    bulkCloseAlerts,
    onConfirm,
    bulkCloseIndex,
    closeAlertsReason,
    runtimeFieldsResolution.runtimeFields,
    onCancel,
    expireTime,
  ]);

  const handleOnSubmit = useCallback(() => {
    if (wildcardWarningExists || malformedMatchesValueExists) {
      setShowConfirmModal(true);
    } else {
      return handleSubmitException();
    }
  }, [wildcardWarningExists, malformedMatchesValueExists, handleSubmitException]);

  const isSubmitButtonDisabled = useMemo(
    () =>
      isSubmitting ||
      isClosingAlerts ||
      exceptionItems.every((item) => item.entries.length === 0) ||
      isLoading ||
      entryErrorExists ||
      expireErrorExists ||
      commentErrorExists ||
      // Bulk close sends the runtime-field map with the close-by-query
      // request; hold submit until the map is resolved so alerts on runtime
      // fields aren't silently skipped.
      (bulkCloseAlerts && runtimeFieldsResolution.isResolving),
    [
      isLoading,
      entryErrorExists,
      exceptionItems,
      isSubmitting,
      isClosingAlerts,
      expireErrorExists,
      commentErrorExists,
      bulkCloseAlerts,
      runtimeFieldsResolution.isResolving,
    ]
  );

  const flyoutAriaLabel = useMemo(() => {
    return listType === ExceptionListTypeEnum.ENDPOINT
      ? headerI18n.EDIT_ENDPOINT_EXCEPTION_TITLE
      : headerI18n.EDIT_EXCEPTION_TITLE;
  }, [listType]);

  const confirmModal = useMemo(() => {
    const labels = CONFIRM_WARNING_MODAL_LABELS(
      listType === ExceptionListTypeEnum.ENDPOINT ? ENDPOINT_EXCEPTION : RULE_EXCEPTION,
      {
        hasWildcardWithWrongOperator: wildcardWarningExists,
        hasMalformedMatchesValue: malformedMatchesFields,
      },
      links
    );

    return (
      <ArtifactConfirmModal
        labels={labels}
        onSuccess={handleSubmitException}
        onCancel={() => setShowConfirmModal(false)}
        data-test-subj="artifactConfirmModal"
      />
    );
  }, [listType, wildcardWarningExists, links, handleSubmitException, malformedMatchesFields]);

  const submitButtonLabel =
    listType === ExceptionListTypeEnum.ENDPOINT
      ? headerI18n.EDIT_ENDPOINT_EXCEPTION_TITLE
      : headerI18n.EDIT_EXCEPTION_TITLE;

  return (
    <>
      <FlyoutTemplate
        size="l"
        resizable
        onClose={handleCloseFlyout}
        data-test-subj="editExceptionFlyout"
        aria-label={flyoutAriaLabel}
      >
        <FlyoutTemplate.Header
          title={flyoutAriaLabel}
          description={rule?.name}
          data-test-subj="exceptionFlyoutTitle"
        />
        <FlyoutTemplate.Body>
          {isLoading && <EuiSkeletonText data-test-subj="loadingEditExceptionFlyout" lines={4} />}
          <FlyoutTemplate.Body.Section title={RULE_EXCEPTION_NAME_LABEL}>
            <ExceptionsFlyoutMeta
              exceptionItemName={exceptionItemName}
              onChange={setExceptionItemMeta}
              hideLabel
            />
          </FlyoutTemplate.Body.Section>
          <FlyoutTemplate.Body.Section title={RULE_EXCEPTION_CONDITIONS}>
            <ExceptionsConditions
              exceptionItemName={exceptionItemName}
              allowLargeValueLists={allowLargeValueLists}
              exceptionListItems={[itemToEdit]}
              exceptionListType={listType}
              indexPatterns={indexPatterns}
              rules={rules}
              selectedOs={selectedOs}
              showOsTypeOptions={listType === ExceptionListTypeEnum.ENDPOINT}
              isEdit
              hideTitle
              onExceptionItemAdd={setExceptionItemsToAdd}
              onSetErrorExists={setConditionsValidationError}
              getExtendedFields={getExtendedFields}
            />
            {(wildcardWarningExists ||
              malformedMatchesValueExists ||
              partialCodeSignatureWarningExists) && (
              <EuiFlexGroup direction="column" gutterSize="s">
                {wildcardWarningExists && <WildCardWithWrongOperatorCallout />}
                {malformedMatchesValueExists && <MalformedMatchesValueCallout />}
                {partialCodeSignatureWarningExists && <PartialCodeSignatureCallout />}
              </EuiFlexGroup>
            )}
          </FlyoutTemplate.Body.Section>
          {!openedFromListDetailPage && listType === ExceptionListTypeEnum.DETECTION && (
            <FlyoutTemplate.Body.Section title={LINKED_TO_LIST_TITLE}>
              <ExceptionsLinkedToLists
                isLoadingReferences={isLoadingReferences}
                errorFetchingReferences={referenceFetchError}
                listAndReferences={ruleReferences != null ? [ruleReferences[list.list_id]] : []}
                hideTitle
              />
            </FlyoutTemplate.Body.Section>
          )}
          {!openedFromListDetailPage &&
            listType === ExceptionListTypeEnum.RULE_DEFAULT &&
            rule != null && (
              <FlyoutTemplate.Body.Section title={LINKED_TO_RULE_TITLE}>
                <ExceptionsLinkedToRule rule={rule} hideTitle />
              </FlyoutTemplate.Body.Section>
            )}
          <FlyoutTemplate.Body.Accordion
            id="editExceptionComments"
            title={i18n.COMMENTS_SECTION_TITLE(itemToEdit.comments.length ?? 0)}
            data-test-subj="exceptionItemCommentsAccordion"
          >
            <ExceptionItemComments
              embedded
              exceptionItemComments={itemToEdit.comments}
              newCommentValue={newComment}
              newCommentOnChange={setComment}
              setCommentError={setCommentError}
            />
          </FlyoutTemplate.Body.Accordion>
          {listType !== ExceptionListTypeEnum.ENDPOINT && (
            <FlyoutTemplate.Body.Section title={EXCEPTION_EXPIRE_TIME_HEADER}>
              <ExceptionsExpireTime
                expireTime={expireTime}
                setExpireTime={setExpireTime}
                setExpireError={setExpireError}
                hideTitle
              />
            </FlyoutTemplate.Body.Section>
          )}
          {hasAlertsUpdate && showAlertCloseOptions && (
            <FlyoutTemplate.Body.Section title={CLOSE_ALERTS_SECTION_TITLE}>
              <ExceptionItemsFlyoutAlertsActions
                exceptionListType={listType}
                shouldBulkCloseAlert={bulkCloseAlerts}
                disableBulkClose={disableBulkClose}
                exceptionListItems={exceptionItems}
                isSignalIndexLoading={isSignalIndexLoading}
                signalIndexNames={signalIndexNames}
                isSignalIndexPatternLoading={isSignalIndexPatternLoading}
                signalIndexPatterns={signalIndexPatterns}
                hasUntypedRuntimeFields={runtimeFieldsResolution.hasUntypedFields}
                closeAlertsReason={closeAlertsReason}
                onDisableBulkClose={setDisableBulkCloseAlerts}
                onUpdateBulkCloseIndex={setBulkCloseIndex}
                onBulkCloseCheckboxChange={setBulkCloseAlerts}
                onCloseAlertsReasonChange={setCloseAlertsReason}
                hideTitle
              />
            </FlyoutTemplate.Body.Section>
          )}
        </FlyoutTemplate.Body>
        <FlyoutTemplate.Footer>
          <FlyoutTemplate.Footer.SecondaryAction
            label={headerI18n.CANCEL}
            onClick={handleCloseFlyout}
            data-test-subj="cancelExceptionEditButton"
          />
          <FlyoutTemplate.Footer.PrimaryAction
            label={submitButtonLabel}
            onClick={handleOnSubmit}
            isDisabled={isSubmitButtonDisabled}
            data-test-subj="editExceptionConfirmButton"
          />
        </FlyoutTemplate.Footer>
      </FlyoutTemplate>
      {showConfirmModal && confirmModal}
    </>
  );
};

export const EditExceptionFlyout = React.memo(EditExceptionFlyoutComponent);

EditExceptionFlyout.displayName = 'EditExceptionFlyout';
