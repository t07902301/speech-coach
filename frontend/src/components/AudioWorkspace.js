import React, { useState, useMemo } from 'react';
import AudioRecorder from './AudioRecorder';
import AudioComparator from './AudioComparator';
import { bufferToWavBlob, sliceAudioBuffer } from '../audio/audioBuffers';

const AudioWorkspace = ({ referenceBuffer, timeRange }) => {
  const [userAudioSource, setUserAudioSource] = useState(null);

  const referenceBlob = useMemo(() => {
    if (!referenceBuffer) return null;
    const sliced = sliceAudioBuffer(referenceBuffer, timeRange.start, timeRange.end);
    return sliced ? bufferToWavBlob(sliced) : null;
  }, [referenceBuffer, timeRange.start, timeRange.end]);

  return (
    <div>
      <AudioRecorder upliftQueryAudioUrl={setUserAudioSource} />
      <hr />
      <AudioComparator
        referenceSource={referenceBlob}
        querySource={userAudioSource}
      />
    </div>
  );
};

export default AudioWorkspace;