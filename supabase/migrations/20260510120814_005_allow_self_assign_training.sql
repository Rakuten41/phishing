/*
  # Allow users to self-assign training

  1. Changes
    - Adds a new INSERT policy on training_assignments allowing users to assign training to themselves
    - The existing admin-only INSERT policy remains for managers assigning to others
  2. Security
    - Users can only insert rows where user_id matches their own auth.uid()
    - assigned_by is set to the user themselves
*/

CREATE POLICY "Users can self-assign training"
  ON training_assignments FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND assigned_by = auth.uid());
