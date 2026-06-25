import { PayloadAction, createSlice } from '@reduxjs/toolkit';

type GoalState = {
  dailyCommitGoal: number;
};

const initialState: GoalState = {
  dailyCommitGoal: 1,
};

const goalsSlice = createSlice({
  name: 'goals',
  initialState,
  reducers: {
    setDailyCommitGoal(state, action: PayloadAction<number>) {
      state.dailyCommitGoal = Math.max(1, action.payload);
    },
  },
});

export const { setDailyCommitGoal } = goalsSlice.actions;

export default goalsSlice.reducer;
