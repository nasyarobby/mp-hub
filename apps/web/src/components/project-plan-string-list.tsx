import { Button, Input } from '@heroui/react';

type Props = {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
};

export function ProjectPlanStringList(props: Props) {
  function updateAt(index: number, value: string) {
    props.onChange(
      props.items.map((item, i) => (i === index ? value : item)),
    );
  }

  function removeAt(index: number) {
    props.onChange(props.items.filter((_, i) => i !== index));
  }

  const addLabel = props.label.toLowerCase().replace(/s$/, '');

  return (
    <fieldset className="grid gap-2">
      <legend className="text-sm font-medium">{props.label}</legend>
      {props.items.map((item, index) => (
        <div key={index} className="flex gap-2">
          <Input
            className="flex-1"
            value={item}
            onChange={(e) => updateAt(index, e.target.value)}
            placeholder={props.placeholder}
          />
          <Button
            type="button"
            variant="secondary"
            onPress={() => removeAt(index)}
          >
            Remove
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        onPress={() => props.onChange([...props.items, ''])}
      >
        Add {addLabel}
      </Button>
    </fieldset>
  );
}
