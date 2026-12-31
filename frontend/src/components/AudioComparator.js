import React, { useState, useEffect, useRef } from 'react';
import Multitrack from 'wavesurfer-multitrack';


const AudioComparator = ({
  referenceSource,
  querySource,
  endpoint = `${process.env.REACT_APP_BACKEND_URL}/speeches/acoustic_evaluation`,
  onEvaluationComplete,
}) => {
  const refUrl = useSourceUrl(referenceSource);
  const queryUrl = useSourceUrl(querySource);

  const containerRef = useRef(null);
  const multitrackRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [offset, setOffset] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [evaluation, setEvaluation] = useState(null);

  // Reset prior score whenever the query recording changes
  useEffect(() => {
    setEvaluation(null);
    setError('');
    setOffset(0);
  }, [queryUrl]);

  useEffect(() => {
    if (!containerRef.current || !refUrl) return;

    const tracks = [
      {
        id: 'reference',
        url: refUrl,
        startPosition: 0,
        draggable: false,
        options: { waveColor: 'hsl(210, 90%, 60%)', progressColor: 'hsl(210, 90%, 30%)' },
      },
    ];

    if (queryUrl) {
      tracks.push({
        id: 'user-recording',
        url: queryUrl,
        startPosition: 0,
        draggable: true,
        options: { waveColor: 'hsl(340, 90%, 60%)', progressColor: 'hsl(340, 90%, 30%)' },
      });
    }

    const multitrack = Multitrack.create(tracks, {
      container: containerRef.current,
      minPxPerSec: 50,
      cursorColor: '#333',
      cursorWidth: 2,
      trackBorderColor: '#ccc',
    });

    multitrackRef.current = multitrack;
    setIsPlaying(false);

    multitrack.on('start-position-change', ({ id, startPosition }) => {
      if (id === 'user-recording') setOffset(startPosition);
    });

    return () => {
      multitrack.destroy();
      multitrackRef.current = null;
    };
  }, [refUrl, queryUrl]);

  const togglePlay = () => {
    if (!multitrackRef.current) return;
    if (isPlaying) {
      multitrackRef.current.pause();
      setIsPlaying(false);
    } else {
      multitrackRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleEvaluate = async () => {
    if (!refUrl || !queryUrl) {
      setError('Both reference and query audio are required.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const [refBlob, queryBlob] = await Promise.all([
        referenceSource instanceof Blob ? Promise.resolve(referenceSource) : fetch(refUrl).then((r) => r.blob()),
        querySource instanceof Blob ? Promise.resolve(querySource) : fetch(queryUrl).then((r) => r.blob()),
      ]);

      const formData = new FormData();
      formData.append('reference_audio', refBlob, 'reference.wav');
      formData.append('query_audio', queryBlob, 'query.wav');
      formData.append('query_start', String(-offset));

      const response = await fetch(endpoint, { method: 'POST', body: formData });
      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        throw new Error(errBody?.description || errBody?.message || response.statusText);
      }

      const result = await response.json();
      setEvaluation(result);
      onEvaluationComplete?.(result);
    } catch (err) {
      setError(err.message || String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section>
      <h3>Multitrack Comparison</h3>
      {!queryUrl && <p>Provide or record a query audio clip to align and compare.</p>}

      <div ref={containerRef} style={{ width: '100%', minHeight: '200px' }} />

      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '12px' }}>
        {queryUrl && (
          <button type="button" onClick={togglePlay}>
            {isPlaying ? 'Pause' : 'Play'}
          </button>
        )}
        <span>Offset: {(-offset).toFixed(2)}s</span>
        <button type="button" onClick={handleEvaluate} disabled={isSubmitting || !refUrl || !queryUrl}>
          {isSubmitting ? 'Evaluating...' : 'Evaluate Audio Discrepancy'}
        </button>
      </div>

      {error && <p style={{ color: 'crimson' }}>Failed: {error}</p>}

      {evaluation && (
        <div style={{ marginTop: '12px', padding: '12px', border: '1px solid #ddd', borderRadius: '6px' }}>
          <strong>Quantitative Summary</strong>
          <div>Acoustic Discrepancy Score: {evaluation.score}</div>
          <div>Alignment Offset Used: {(-offset).toFixed(2)}s</div>
        </div>
      )}
    </section>
  );
};

export default AudioComparator;