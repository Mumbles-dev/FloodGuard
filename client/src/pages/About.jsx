export default function About() {
  return (
    <>
      <div>
        <h1>About</h1>
        <p className="subtitle">FloodWatch shows water levels reported by flood sensors.</p>
      </div>
      <section className="card detail prose">
        <h2>How it works</h2>
        <p>Sensors send water depth readings to the server. This site refreshes them about every 30 seconds.</p>
        <h2>Limitations</h2>
        <p>Readings only describe the spot where a sensor is installed. Sensors can fail or lose connection. This site does not replace official flood warnings.</p>
      </section>
    </>
  );
}