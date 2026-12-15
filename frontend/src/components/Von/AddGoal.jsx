import React, { useState } from "react";
import { Card, Field } from "../settings/formParts";
import { uuidv4 } from "../../utils/uuid";

const EMPTY = { name: "", target: "", saved: "", targetDate: "" };

export default function AddGoal({ onAdd, disabled }) {
  const [form, setForm] = useState(EMPTY);

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const goal = {
      uuid: uuidv4(),
      ...form,
      target: Number(form.target),
      saved: Number(form.saved),
    };
    if (await onAdd(goal)) setForm(EMPTY);
  };

  return (
    <Card
      title="New goal"
      action="Add Goal"
      onSubmit={handleSubmit}
      disabled={disabled}
    >
      <Field
        label="Goal name"
        required
        value={form.name}
        onChange={update("name")}
      />
      <Field
        label="Target amount (₱)"
        type="number"
        required
        min="0.01"
        step="0.01"
        value={form.target}
        onChange={update("target")}
      />
      <Field
        label="Current saved amount (₱)"
        type="number"
        required
        min="0"
        step="0.01"
        value={form.saved}
        onChange={update("saved")}
      />
      <Field
        label="Target date"
        type="date"
        required
        value={form.targetDate}
        onChange={update("targetDate")}
      />
    </Card>
  );
}