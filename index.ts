import * as pulumi from "@pulumi/pulumi";
import * as gcp from "@pulumi/gcp";

const project = gcp.config.project;
const functionBucket = new gcp.storage.Bucket("fn-bucket", {
    name: `${project}-function-bucket`,
    location: "ASIA-NORTHEAST1",
});
const functionObject = new gcp.storage.BucketObject("fn-object", {
    name: "function-source.zip",
    bucket: functionBucket.name,
    source: new pulumi.asset.AssetArchive({
        "main.js": new pulumi.asset.FileAsset("./js/main.js"),
        "package.json": new pulumi.asset.FileAsset("./js/package.json"),
    }),
});

const _cloudFunction = new gcp.cloudfunctionsv2.Function("function", {
    description: "A simple Cloud Function triggered by Cloud Scheduler",
    location: "asia-northeast1",
    buildConfig: {
        runtime: "nodejs22",
        entryPoint: "helloWorld",
        source: {
            storageSource: {
                bucket: functionBucket.name,
                object: functionObject.name,
            },
        },
    },
    serviceConfig: {
        maxInstanceCount: 1,
        availableMemory: "256M",
        timeoutSeconds: 60,
    },
});

const schedulerServiceAccount = new gcp.serviceaccount.Account("scheduler-sa", {
    accountId: "cloud-scheduler-sa",
    displayName: "Cloud Scheduler Service Account",
});

const invoker = new gcp.cloudfunctionsv2.FunctionIamMember("invoker", {
    project: _cloudFunction.project,
    location: _cloudFunction.location,
    cloudFunction: _cloudFunction.name,
    role: "roles/cloudfunctions.invoker",
    member: pulumi.interpolate`serviceAccount:${schedulerServiceAccount.email}`,
});

const cloudRunInvoker = new gcp.cloudrun.IamMember("cloud_run_invoker", {
    project: _cloudFunction.project,
    location: _cloudFunction.location,
    service: _cloudFunction.name,
    role: "roles/run.invoker",
    member: pulumi.interpolate`serviceAccount:${schedulerServiceAccount.email}`,
});

const schedulerJob = new gcp.cloudscheduler.Job("scheduler-job", {
    name: "scheduler-job",
    description: "Trigger Cloud Function every hour",
    schedule: "0 10 * * *",
    project: _cloudFunction.project,
    region: _cloudFunction.location,
    httpTarget: {
        uri: _cloudFunction.url,
        httpMethod: "GET",
        oidcToken: {
            audience: _cloudFunction.url,
            serviceAccountEmail: schedulerServiceAccount.email,
        },
    },
});
