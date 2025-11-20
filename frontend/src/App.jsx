// frontend/src/App.jsx
import { useEffect, useState } from 'react';
import './App.css';

const API_URL = 'http://localhost:4000/api/contribution';

function App() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  const [type, setType] = useState('percent');
  const [value, setValue] = useState(10);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(API_URL);
        const json = await res.json();
        setData(json);
        setType(json.contributionType);
        setValue(json.contributionValue);
      } catch (err) {
        console.error(err);
        setError('Failed to load data from server.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contributionType: type,
          contributionValue: Number(value),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Request failed');
      }
      setData(json);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="page">Loading…</div>;
  }
  

  if (!data) {
    return (
      <div className="page">
        <h1>401(k) Contribution Planner</h1>
        <p>Could not load data from the server.</p>
        {error && <p className="error">{error}</p>}
      </div>
    );
  }

  const ytd = data?.ytd;
  const proj = data?.projection;

  return (
    <div className="page">
      <header className="page-header">
        <h1>401(k) Contribution Planner</h1>
        <p className="subtitle">
          Choose how much to contribute each paycheck and see the impact on your retirement savings.
        </p>
      </header>

      <main>
        <form className="card" onSubmit={handleSave}>
          <h2>Contribution settings</h2>

          <div className="field">
            <label className="field-label">Contribution type</label>
            <div className="option-row">
              <label>
                <input
                  type="radio"
                  name="type"
                  value="percent"
                  checked={type === 'percent'}
                  onChange={() => setType('percent')}
                />
                <span>Percentage of paycheck</span>
              </label>
              <label>
                <input
                  type="radio"
                  name="type"
                  value="dollar"
                  checked={type === 'dollar'}
                  onChange={() => setType('dollar')}
                />
                <span>Dollar amount per paycheck</span>
              </label>
            </div>
          </div>

          <div className="field">
            <label className="field-label">
              Contribution rate ({type === 'percent' ? '% of paycheck' : '$ per paycheck'})
            </label>
            <div className="option-row">
              <input
                type="range"
                min={type === 'percent' ? 0 : 0}
                max={type === 'percent' ? 20 : 20000}
                step={type === 'percent' ? 1 : 100}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
              <input
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="number-input"
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="primary-btn">
            {saving ? 'Saving…' : 'Save contribution rate'}
          </button>

          {error && <p className="error">{error}</p>}

          <p className="hint">
            Your choice is stored on the server and will be used when you reload this page.
          </p>
        </form>

        <section className="grid">
          <div className="card">
            <h2>Paycheck & YTD snapshot</h2>
            <p>
              <strong>Salary:</strong> ${data.salary.toLocaleString()}
            </p>
            <p>
              <strong>Paychecks per year:</strong> {data.paychecksPerYear}
            </p>
            <p>
              <strong>Contribution per paycheck:</strong>{' '}
              ${Math.round(ytd.perPaycheck).toLocaleString()}
            </p>
            <p>
              <strong>Mock YTD contributions:</strong>{' '}
              ${Math.round(ytd.ytd).toLocaleString()} ({ytd.numPaychecksSoFar} paychecks)
            </p>
          </div>

          <div className="card">
            <h2>Retirement impact (mock)</h2>
            <p>
              <strong>Current age:</strong> {data.currentAge}
            </p>
            <p>
              <strong>Retirement age:</strong> {data.retirementAge}
            </p>
            <p>
              <strong>Current effective contribution:</strong>{' '}
              {proj.effectivePercent.toFixed(1)}% of salary
            </p>
            <p>
              <strong>Projected balance at 65:</strong>{' '}
              ${Math.round(proj.projected).toLocaleString()}
            </p>
            <p>
              <strong>With +1% of salary:</strong>{' '}
              ${Math.round(proj.projectedPlus).toLocaleString()}
            </p>
            <small className="disclaimer">
              Assumes a 7% average annual return and level contributions. For illustration only.
            </small>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
