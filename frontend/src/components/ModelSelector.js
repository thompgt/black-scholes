import React from 'react';

const ModelSelector = ({ models, selectedModel, onModelSelect }) => {
  return (
    <div className="model-selector">
      <h2>Select a Pricing Model</h2>
      <div className="model-grid">
        {models.map((model) => (
          <div
            key={model.id}
            className={`model-card ${selectedModel?.id === model.id ? 'selected' : ''}`}
            onClick={() => onModelSelect(model)}
          >
            <h3>{model.name}</h3>
            <p>{model.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ModelSelector;
