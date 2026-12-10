/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import {
  EuiButton,
  EuiButtonEmpty,
  EuiButtonIcon,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFormRow,
  EuiHorizontalRule,
  EuiIconTip,
  EuiSpacer,
  EuiText,
  EuiTitle,
  EuiToolTip,
} from '@elastic/eui';
import type {
  ArrayFieldItemTemplateProps,
  ArrayFieldTemplateProps,
  FieldTemplateProps,
  IconButtonProps,
  ObjectFieldTemplateProps,
  RJSFSchema,
  SubmitButtonProps,
  TemplatesType,
} from '@rjsf/utils';
import { getSubmitButtonOptions } from '@rjsf/utils';
import React from 'react';
import { i18n } from '@kbn/i18n';
import {
  CheckboxWidget,
  CheckboxesWidget,
  HiddenWidget,
  JsonObjectField,
  RadioWidget,
} from './page_widgets';

const moveUpLabel = i18n.translate('workflowsPages.form.array.moveUp', {
  defaultMessage: 'Move up',
});
const moveDownLabel = i18n.translate('workflowsPages.form.array.moveDown', {
  defaultMessage: 'Move down',
});
const copyLabel = i18n.translate('workflowsPages.form.array.copy', {
  defaultMessage: 'Copy item',
});
const removeLabel = i18n.translate('workflowsPages.form.array.remove', {
  defaultMessage: 'Remove item',
});
const addLabel = i18n.translate('workflowsPages.form.array.add', { defaultMessage: 'Add item' });
const requiredLabel = i18n.translate('workflowsPages.form.required', {
  defaultMessage: 'Required',
});
const clearLabel = i18n.translate('workflowsPages.form.clear', { defaultMessage: 'Clear' });

const ROOT_ID = 'root';

/** The page state that the form templates read. */
export interface PageFormContext {
  isSubmitting: boolean;
  /** False until every required field has a value. */
  canSubmit: boolean;
}

/**
 * One field in an EUI form row. Every author text (label, description, help) renders as plain
 * text, so markdown and HTML in the YAML stay text.
 */
const FieldTemplate = ({
  id,
  label,
  displayLabel,
  rawDescription,
  rawHelp,
  rawErrors,
  required,
  hidden,
  schema,
  uiSchema,
  children,
}: FieldTemplateProps) => {
  // RJSF sets `hidden` only for the widget name. The page resolves names to components.
  if (hidden || uiSchema?.['ui:widget'] === HiddenWidget) {
    return <div hidden>{children}</div>;
  }
  // An object lays out its own fields. A leaf field, a list, or a JSON object gets a form row.
  const isJsonObject = uiSchema?.['ui:field'] === JsonObjectField;
  if (schema.type === 'object' && !isJsonObject) {
    return children;
  }
  // RJSF hides the label of a list and a JSON object, but they need their name above them.
  // A list that is a whole group sets `label: false`: the group title names it, and each item
  // keeps its own name. A checkbox draws its label on the control, so the row does not repeat it.
  const labelOption = (uiSchema?.['ui:options'] as { label?: boolean } | undefined)?.label;
  const showLabel =
    labelOption !== false &&
    uiSchema?.['ui:widget'] !== CheckboxWidget &&
    (displayLabel || schema.type === 'array' || isJsonObject);
  // EUI help pattern: the description is the hint under the field, and `ui:help` is a tooltip
  // next to the label. A field without a label row (a checkbox) shows both under the field.
  const showHelpTip = showLabel && Boolean(rawHelp);
  // A description that the field shows as its placeholder is not repeated under the field.
  const shownAsPlaceholder = rawDescription && rawDescription === uiSchema?.['ui:placeholder'];
  // A group of controls is named by a legend. A single control by a label for its id.
  const widget = uiSchema?.['ui:widget'];
  // A checkbox list is read before the choices, so its description sits under the label.
  const readBeforeChoices =
    widget === CheckboxesWidget && Boolean(rawDescription) && !shownAsPlaceholder;
  const helpText = [
    readBeforeChoices || shownAsPlaceholder ? undefined : rawDescription,
    showHelpTip ? undefined : rawHelp,
  ]
    .filter(Boolean)
    .join(' ');
  const isGroup = schema.type === 'array' || widget === RadioWidget || widget === CheckboxesWidget;
  // The first list row can be required. Rows added after it are optional.
  const addedListItem = /_(\d+)$/.exec(id);
  const isOptionalListItem = addedListItem !== null && Number(addedListItem[1]) > 0;
  return (
    <EuiFormRow
      id={id}
      labelType={isGroup ? 'legend' : 'label'}
      label={
        showLabel ? (
          <>
            {label}
            {showHelpTip && (
              <>
                {' '}
                <EuiIconTip content={rawHelp} position="right" />
              </>
            )}
          </>
        ) : undefined
      }
      labelAppend={
        showLabel && required && !isOptionalListItem ? (
          <EuiText size="xs" color="subdued">
            {requiredLabel}
          </EuiText>
        ) : undefined
      }
      helpText={helpText || undefined}
      isInvalid={Boolean(rawErrors?.length)}
      error={rawErrors}
      fullWidth
    >
      {readBeforeChoices ? (
        <div>
          <EuiText size="xs" color="subdued">
            <p>{rawDescription}</p>
          </EuiText>
          <EuiSpacer size="s" />
          {children}
        </div>
      ) : widget === CheckboxWidget && required ? (
        <EuiFlexGroup
          justifyContent="spaceBetween"
          alignItems="center"
          gutterSize="s"
          responsive={false}
        >
          <EuiFlexItem grow={false}>{children}</EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiText size="xs" color="subdued">
              {requiredLabel}
            </EuiText>
          </EuiFlexItem>
        </EuiFlexGroup>
      ) : (
        children
      )}
    </EuiFormRow>
  );
};

/** The root object draws only its fields: the page draws the heading. A nested object gets a titled group. */
const ObjectFieldTemplate = ({
  properties,
  title,
  description,
  fieldPathId,
  uiSchema,
}: ObjectFieldTemplateProps) => {
  const isRoot = fieldPathId.$id === ROOT_ID;
  const visible = properties.filter((property) => {
    const fieldUi = uiSchema?.[property.name] as { 'ui:widget'?: unknown } | undefined;
    return !property.hidden && fieldUi?.['ui:widget'] !== HiddenWidget;
  });
  if (isRoot) {
    return (
      <EuiFlexGroup direction="column" gutterSize="none">
        {visible.map((property, index) => (
          <div key={property.name}>
            {index > 0 && (
              <>
                <EuiSpacer size="l" />
                <EuiHorizontalRule margin="none" />
                <EuiSpacer size="l" />
              </>
            )}
            {property.content}
          </div>
        ))}
      </EuiFlexGroup>
    );
  }
  const fields = (
    <EuiFlexGroup direction="column" gutterSize="m">
      {visible.map((property) => (
        <div key={property.name}>{property.content}</div>
      ))}
    </EuiFlexGroup>
  );
  const hasHeading = Boolean(title) || (typeof description === 'string' && Boolean(description));
  // The title names the group. A box around one field does not add a boundary, so the
  // space between titles is what separates the groups.
  return (
    <div>
      {title && (
        <EuiTitle size="xs">
          <h2>{title}</h2>
        </EuiTitle>
      )}
      {typeof description === 'string' && description && (
        <EuiText size="xs" color="subdued">
          <p>{description}</p>
        </EuiText>
      )}
      {hasHeading && <EuiSpacer size="m" />}
      {fields}
    </div>
  );
};

interface IconActionProps {
  iconType: string;
  label: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  isDisabled?: boolean;
  color?: 'danger';
}

const IconAction = ({ iconType, label, onClick, isDisabled, color }: IconActionProps) => (
  <EuiToolTip content={label} disableScreenReaderOutput>
    <EuiButtonIcon
      iconType={iconType}
      aria-label={label}
      color={color}
      isDisabled={isDisabled}
      onClick={onClick}
    />
  </EuiToolTip>
);

const ArrayFieldItemTemplate = ({
  children,
  buttonsProps,
  hasToolbar,
  disabled,
  readonly,
}: ArrayFieldItemTemplateProps) => {
  const { hasMoveUp, hasMoveDown, hasCopy, hasRemove, index } = buttonsProps;
  const isLocked = Boolean(disabled || readonly);
  // The first tag is required. Only a tag added after it can be removed.
  const showRemove = hasRemove && index > 0;
  const showToolbar = hasToolbar && (hasMoveUp || hasMoveDown || hasCopy || showRemove);
  return (
    <EuiFlexGroup gutterSize="s" alignItems="flexEnd" responsive={false}>
      <EuiFlexItem>{children}</EuiFlexItem>
      {showToolbar && (
        <EuiFlexItem grow={false} style={{ marginBottom: 8 }}>
          <EuiFlexGroup gutterSize="xs" responsive={false}>
            {(hasMoveUp || hasMoveDown) && (
              <>
                <IconAction
                  iconType="chevronSingleUp"
                  label={moveUpLabel}
                  isDisabled={isLocked || !hasMoveUp}
                  onClick={buttonsProps.onMoveUpItem}
                />
                <IconAction
                  iconType="chevronSingleDown"
                  label={moveDownLabel}
                  isDisabled={isLocked || !hasMoveDown}
                  onClick={buttonsProps.onMoveDownItem}
                />
              </>
            )}
            {hasCopy && (
              <IconAction
                iconType="copy"
                label={copyLabel}
                isDisabled={isLocked}
                onClick={buttonsProps.onCopyItem}
              />
            )}
            {showRemove && (
              <IconAction
                iconType="trash"
                color="danger"
                label={removeLabel}
                isDisabled={isLocked}
                onClick={buttonsProps.onRemoveItem}
              />
            )}
          </EuiFlexGroup>
        </EuiFlexItem>
      )}
    </EuiFlexGroup>
  );
};

/** The form row around a list shows its label and errors, so the list draws only items and Add. */
const ArrayFieldTemplate = ({
  items,
  canAdd,
  onAddClick,
  disabled,
  readonly,
}: ArrayFieldTemplateProps) => (
  <EuiFlexGroup direction="column" gutterSize="s">
    {items}
    {canAdd && (
      <div>
        <EuiButtonEmpty
          iconType="plus"
          size="s"
          flush="left"
          onClick={onAddClick}
          isDisabled={disabled || readonly}
          data-test-subj="workflowPageArrayAdd"
        >
          {addLabel}
        </EuiButtonEmpty>
      </div>
    )}
  </EuiFlexGroup>
);

/** EUI icon buttons for the places RJSF draws a button outside a list item. */
const iconButton =
  (iconType: string, label: string) =>
  ({ onClick, disabled }: IconButtonProps) => (
    <IconAction
      iconType={iconType}
      label={label}
      isDisabled={disabled}
      onClick={onClick as React.MouseEventHandler<HTMLButtonElement> | undefined}
    />
  );

const SubmitButton = ({
  uiSchema,
  registry,
}: SubmitButtonProps<unknown, RJSFSchema, PageFormContext>) => {
  const { norender, submitText } = getSubmitButtonOptions(uiSchema);
  if (norender) {
    return null;
  }
  return (
    <>
      <EuiSpacer size="l" />
      <EuiFlexGroup justifyContent="flexEnd" responsive={false}>
        <EuiButton
          type="submit"
          fill
          isDisabled={!registry.formContext.canSubmit || registry.formContext.isSubmitting}
          isLoading={registry.formContext.isSubmitting}
          data-test-subj="workflowPageSubmit"
        >
          {submitText}
        </EuiButton>
      </EuiFlexGroup>
    </>
  );
};

export const pageTemplates: Partial<TemplatesType> = {
  FieldTemplate,
  ObjectFieldTemplate,
  ArrayFieldTemplate,
  ArrayFieldItemTemplate,
  ButtonTemplates: {
    SubmitButton,
    AddButton: iconButton('plus', addLabel),
    RemoveButton: iconButton('trash', removeLabel),
    MoveUpButton: iconButton('chevronSingleUp', moveUpLabel),
    MoveDownButton: iconButton('chevronSingleDown', moveDownLabel),
    CopyButton: iconButton('copy', copyLabel),
    ClearButton: iconButton('cross', clearLabel),
  },
};
