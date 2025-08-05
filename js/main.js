exports.helloWorld = (req, res) => {
    console.log('Hello from Cloud Function triggered by Cloud Scheduler!');
    res.status(200).send('Hello from Cloud Function!');
};
